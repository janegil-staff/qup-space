// apps/api/tests/helpers/sockets.js
import { io as connect } from 'socket.io-client';

/** Connect a client and wait for the connection (or the connect error). */
export function client(url, token) {
  return new Promise((resolve, reject) => {
    const socket = connect(url, {
      auth: { token },
      transports: ['websocket'],
      reconnection: false,
    });
    socket.once('connect', () => resolve(socket));
    socket.once('connect_error', (err) => {
      socket.close();
      reject(err);
    });
  });
}

/** Emit with an acknowledgement and wait for it. */
export function ask(socket, event, payload) {
  return new Promise((resolve) => socket.emit(event, payload, resolve));
}

/** Wait for the next `event` on `socket` (rejects after `ms`). */
export function next(socket, event, ms = 2000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`timed out waiting for ${event}`)), ms);
    socket.once(event, (payload) => {
      clearTimeout(timer);
      resolve(payload);
    });
  });
}

/** Resolve true if `event` does NOT arrive within `ms`. */
export function silent(socket, event, ms = 300) {
  return new Promise((resolve) => {
    const handler = () => resolve(false);
    socket.once(event, handler);
    setTimeout(() => {
      socket.off(event, handler);
      resolve(true);
    }, ms);
  });
}
