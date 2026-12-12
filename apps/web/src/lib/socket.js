// apps/web/src/lib/socket.js
'use client';

import { io } from 'socket.io-client';
import { API_URL, endSession, getAccessToken, refreshSession, setSocketId } from './api';

let socket = null;
let authRetries = 0;

/** One shared Socket.IO connection to the API, authenticated with the current access token. */
export function getSocket() {
  if (socket) return socket;

  socket = io(new URL(API_URL).origin, {
    autoConnect: false,
    withCredentials: true,
    transports: ['websocket', 'polling'],
    // A function, so every (re)connect sends the newest access token.
    auth: (cb) => cb({ token: getAccessToken() }),
  });

  socket.on('connect', () => {
    authRetries = 0;
    setSocketId(socket.id);
  });
  socket.on('disconnect', () => setSocketId(null));

  // "Log out everywhere", a password change elsewhere or account deletion ended this session.
  socket.on('session:ended', endSession);
  socket.on('account:deleted', endSession);

  // An expired access token is rejected by the server: refresh once and reconnect.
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
