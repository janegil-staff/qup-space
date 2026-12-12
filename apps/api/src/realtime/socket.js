// apps/api/src/realtime/socket.js
// Socket.IO server: authenticated connections, workspace/project rooms and presence.
import { Server } from 'socket.io';
import { env } from '../config/env.js';
import { defaultAccess } from './access.js';

let io = null;

/** projectId → Map(userId → { user, sockets: Set<socketId> }) */
const presence = new Map();

export const rooms = {
  user: (id) => `user:${id}`,
  workspace: (id) => `ws:${id}`,
  project: (id) => `project:${id}`,
};

function viewers(projectId) {
  return [...(presence.get(projectId)?.values() ?? [])].map((v) => v.user);
}

function broadcastPresence(projectId) {
  io?.to(rooms.project(projectId)).emit('presence', { projectId, users: viewers(projectId) });
}

function addViewer(socket, projectId) {
  const user = socket.data.user;
  if (!presence.has(projectId)) presence.set(projectId, new Map());
  const map = presence.get(projectId);
  if (!map.has(user.id)) map.set(user.id, { user, sockets: new Set() });
  map.get(user.id).sockets.add(socket.id);
}

function removeViewer(socket, projectId) {
  const map = presence.get(projectId);
  const entry = map?.get(socket.data.user.id);
  if (!entry) return;
  entry.sockets.delete(socket.id);
  if (entry.sockets.size === 0) map.delete(socket.data.user.id);
  if (map.size === 0) presence.delete(projectId);
}

function leaveProject(socket, projectId) {
  if (!socket.data.projects.has(projectId)) return;
  socket.data.projects.delete(projectId);
  socket.leave(rooms.project(projectId));
  removeViewer(socket, projectId);
  broadcastPresence(projectId);
}

/**
 * Attach Socket.IO to the HTTP server.
 * `access` decides who may connect and join rooms (swappable in tests).
 */
export function initRealtime(httpServer, access = defaultAccess) {
  io = new Server(httpServer, {
    cors: { origin: env.corsOrigins, credentials: true },
    pingInterval: 25_000,
    pingTimeout: 20_000,
  });

  // Clients connect with { auth: { token: <accessToken> } }.
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) throw new Error('missing token');
      socket.data.user = await access.authenticate(token);
      socket.data.projects = new Map(); // projectId → workspaceId
      next();
    } catch {
      next(new Error('unauthorized'));
    }
  });

  io.on('connection', (socket) => {
    const user = socket.data.user;
    socket.join(rooms.user(user.id));

    socket.on('workspace:join', async (payload, ack) => {
      const workspaceId = String(payload?.workspaceId ?? '');
      const ok = await access.canJoinWorkspace(user.id, workspaceId).catch(() => false);
      if (!ok) return ack?.({ ok: false, error: 'FORBIDDEN' });

      // One workspace at a time: leave the previous one and its projects.
      for (const room of socket.rooms) {
        if (room.startsWith('ws:') && room !== rooms.workspace(workspaceId)) socket.leave(room);
      }
      for (const [projectId, wsId] of socket.data.projects) {
        if (wsId !== workspaceId) leaveProject(socket, projectId);
      }
      socket.join(rooms.workspace(workspaceId));
      ack?.({ ok: true });
    });

    socket.on('project:join', async (payload, ack) => {
      const projectId = String(payload?.projectId ?? '');
      const workspaceId = await access.canJoinProject(user.id, projectId).catch(() => null);
      if (!workspaceId) return ack?.({ ok: false, error: 'FORBIDDEN' });

      socket.data.projects.set(projectId, String(workspaceId));
      socket.join(rooms.project(projectId));
      addViewer(socket, projectId);
      broadcastPresence(projectId);
      ack?.({ ok: true, users: viewers(projectId) });
    });

    socket.on('project:leave', (payload) => leaveProject(socket, String(payload?.projectId ?? '')));

    socket.on('disconnect', () => {
      for (const projectId of [...socket.data.projects.keys()]) leaveProject(socket, projectId);
    });
  });

  return io;
}

export function getIo() {
  return io;
}

/** Send to everyone in a room except the socket that caused the change. */
function emit(room, event, payload, exceptSocketId) {
  if (!io) return;
  const target = exceptSocketId ? io.to(room).except(exceptSocketId) : io.to(room);
  target.emit(event, payload);
}

export const emitToProject = (projectId, event, payload, except) =>
  emit(rooms.project(String(projectId)), event, payload, except);

export const emitToWorkspace = (workspaceId, event, payload, except) =>
  emit(rooms.workspace(String(workspaceId)), event, payload, except);

/** To all of one user's connected devices. */
export const emitToUser = (userId, event, payload) =>
  emit(rooms.user(String(userId)), event, payload);

/** After a member is removed: take all their sockets out of the workspace and its projects. */
export async function removeUserFromWorkspace(userId, workspaceId) {
  if (!io) return;
  const wsId = String(workspaceId);
  const sockets = await io.in(rooms.user(String(userId))).fetchSockets();
  for (const s of sockets) {
    s.leave(rooms.workspace(wsId));
    const real = io.sockets.sockets.get(s.id);
    if (!real) continue;
    for (const [projectId, projectWs] of real.data.projects) {
      if (projectWs === wsId) leaveProject(real, projectId);
    }
    real.emit('workspace:removed', { workspaceId: wsId });
  }
}

/**
 * Disconnect every socket of one user (log out everywhere, password change, deletion).
 * The client gets `reason` as an event first, so it knows to end the session.
 */
export async function disconnectUser(userId, reason = 'session:ended', exceptSocketId = null) {
  if (!io) return;
  const sockets = await io.in(rooms.user(String(userId))).fetchSockets();
  for (const s of sockets) {
    if (s.id === exceptSocketId) continue;
    s.emit(reason, {});
    s.disconnect(true);
  }
}

export async function closeRealtime() {
  if (!io) return;
  await io.close();
  io = null;
  presence.clear();
}
