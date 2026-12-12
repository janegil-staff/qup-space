// apps/api/tests/realtime.test.js
// Socket.IO rooms, presence and broadcasting with stubbed access checks (no database).
import { createServer } from 'node:http';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import {
  closeRealtime,
  emitToProject,
  emitToWorkspace,
  initRealtime,
  removeUserFromWorkspace,
} from '../src/realtime/socket.js';
import { ask, client, next, silent } from './helpers/sockets.js';

const users = {
  alice: { id: 'u-alice', name: 'Alice', avatarUrl: null },
  bob: { id: 'u-bob', name: 'Bob', avatarUrl: null },
  eve: { id: 'u-eve', name: 'Eve', avatarUrl: null },
};

const access = {
  async authenticate(token) {
    if (!users[token]) throw new Error('bad token');
    return users[token];
  },
  async canJoinWorkspace(userId, workspaceId) {
    return workspaceId === 'ws1' && userId !== 'u-eve';
  },
  async canJoinProject(userId, projectId) {
    return projectId === 'p1' && userId !== 'u-eve' ? 'ws1' : null;
  },
};

let server;
let url;
const open = [];

async function connectAs(name) {
  const socket = await client(url, name);
  open.push(socket);
  return socket;
}

beforeAll(async () => {
  server = createServer();
  initRealtime(server, access);
  await new Promise((resolve) => server.listen(0, resolve));
  url = `http://localhost:${server.address().port}`;
});

afterEach(() => {
  open.splice(0).forEach((s) => s.close());
});

afterAll(async () => {
  await closeRealtime();
  await new Promise((resolve) => server.close(resolve));
});

describe('connection', () => {
  it('rejects missing and invalid tokens', async () => {
    await expect(client(url, undefined)).rejects.toThrow('unauthorized');
    await expect(client(url, 'nobody')).rejects.toThrow('unauthorized');
  });

  it('accepts a valid token', async () => {
    const alice = await connectAs('alice');
    expect(alice.connected).toBe(true);
  });
});

describe('rooms', () => {
  it('only lets members join a workspace or project', async () => {
    const alice = await connectAs('alice');
    const eve = await connectAs('eve');
    expect(await ask(alice, 'workspace:join', { workspaceId: 'ws1' })).toEqual({ ok: true });
    expect(await ask(eve, 'workspace:join', { workspaceId: 'ws1' })).toEqual({
      ok: false,
      error: 'FORBIDDEN',
    });
    expect(await ask(eve, 'project:join', { projectId: 'p1' })).toEqual({
      ok: false,
      error: 'FORBIDDEN',
    });
    expect(await ask(alice, 'workspace:join', {})).toMatchObject({ ok: false });
  });

  it('broadcasts to rooms, skipping the socket that made the change', async () => {
    const alice = await connectAs('alice');
    const bob = await connectAs('bob');
    const eve = await connectAs('eve');
    await ask(alice, 'project:join', { projectId: 'p1' });
    await ask(bob, 'project:join', { projectId: 'p1' });
    await ask(alice, 'workspace:join', { workspaceId: 'ws1' });
    await ask(bob, 'workspace:join', { workspaceId: 'ws1' });

    const bobGets = next(bob, 'task:updated');
    const aliceSilent = silent(alice, 'task:updated');
    const eveSilent = silent(eve, 'task:updated');
    emitToProject('p1', 'task:updated', { task: { id: 't1' } }, alice.id);
    expect(await bobGets).toEqual({ task: { id: 't1' } });
    expect(await aliceSilent).toBe(true);
    expect(await eveSilent).toBe(true);

    const both = Promise.all([next(alice, 'members:changed'), next(bob, 'members:changed')]);
    emitToWorkspace('ws1', 'members:changed', {});
    await expect(both).resolves.toHaveLength(2);
  });
});

describe('presence', () => {
  it('tracks who is viewing a project', async () => {
    const alice = await connectAs('alice');
    const joined = await ask(alice, 'project:join', { projectId: 'p1' });
    expect(joined).toEqual({ ok: true, users: [users.alice] });

    const bob = await connectAs('bob');
    const aliceSeesBob = next(alice, 'presence');
    await ask(bob, 'project:join', { projectId: 'p1' });
    expect((await aliceSeesBob).users.map((u) => u.name)).toEqual(['Alice', 'Bob']);

    const aliceSeesBobLeave = next(alice, 'presence');
    bob.close();
    expect((await aliceSeesBobLeave).users.map((u) => u.name)).toEqual(['Alice']);
  });

  it('counts a user with two tabs once, until both close', async () => {
    const watcher = await connectAs('bob');
    await ask(watcher, 'project:join', { projectId: 'p1' });

    const tab1 = await connectAs('alice');
    const tab2 = await connectAs('alice');
    await ask(tab1, 'project:join', { projectId: 'p1' });
    const afterTab2 = next(watcher, 'presence');
    await ask(tab2, 'project:join', { projectId: 'p1' });
    expect((await afterTab2).users.map((u) => u.name)).toEqual(['Bob', 'Alice']);

    const afterTab1Closes = next(watcher, 'presence');
    tab1.close();
    expect((await afterTab1Closes).users.map((u) => u.name)).toEqual(['Bob', 'Alice']);

    const afterTab2Leaves = next(watcher, 'presence');
    tab2.emit('project:leave', { projectId: 'p1' });
    expect((await afterTab2Leaves).users.map((u) => u.name)).toEqual(['Bob']);
  });
});

describe('removing a member', () => {
  it('takes their sockets out of the workspace and its projects', async () => {
    const alice = await connectAs('alice');
    const bob = await connectAs('bob');
    await ask(alice, 'workspace:join', { workspaceId: 'ws1' });
    await ask(bob, 'workspace:join', { workspaceId: 'ws1' });
    await ask(alice, 'project:join', { projectId: 'p1' });
    await ask(bob, 'project:join', { projectId: 'p1' });

    const bobNotified = next(bob, 'workspace:removed');
    const alicePresence = next(alice, 'presence');
    await removeUserFromWorkspace('u-bob', 'ws1');
    expect(await bobNotified).toEqual({ workspaceId: 'ws1' });
    expect((await alicePresence).users.map((u) => u.name)).toEqual(['Alice']);

    const bobSilent = silent(bob, 'task:created');
    const bobSilentWs = silent(bob, 'tasks:changed');
    emitToProject('p1', 'task:created', { task: { id: 't2' } });
    emitToWorkspace('ws1', 'tasks:changed', {});
    expect(await bobSilent).toBe(true);
    expect(await bobSilentWs).toBe(true);
  });
});
