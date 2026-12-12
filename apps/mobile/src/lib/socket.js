// apps/mobile/src/lib/socket.js
import { io } from 'socket.io-client';
import { API_URL, endSession, getAccessToken, refreshSession, setSocketId } from './api';

let socket = null;
let authRetries = 0;

/** One shared Socket.IO connection, authenticated with the newest access token. */
export function getSocket() {
  if (socket) return socket;
  socket = io(new URL(API_URL).origin, {
    autoConnect: false,
    transports: ['websocket'],
    auth: (cb) => cb({ token: getAccessToken() }),
  });
  socket.on('connect', () => {
    authRetries = 0;
    setSocketId(socket.id);
  });
  socket.on('disconnect', () => setSocketId(null));
  // "Log out everywhere", a password change on another device, or account deletion.
  socket.on('session:ended', () => endSession());
  socket.on('account:deleted', () => endSession());
  socket.on('connect_error', async (err) => {
    if (err.message !== 'unauthorized' || authRetries >= 2) return;
    authRetries += 1;
    try {
      await refreshSession();
      socket?.connect();
    } catch {
      // The API client ends the session when refresh fails.
    }
  });
  return socket;
}

export function closeSocket() {
  socket?.disconnect();
  socket?.removeAllListeners();
  socket = null;
  setSocketId(null);
}
