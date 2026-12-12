// apps/web/src/lib/api.js
// Fetch wrapper for the Qup Space API.
// The access token lives in memory; the refresh token is an httpOnly cookie the browser sends to /auth.

export const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

export class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

let accessToken = null;
let refreshing = null;
let socketId = null;
const listeners = new Set();

export function setAccessToken(token) {
  accessToken = token;
}

export function getAccessToken() {
  return accessToken;
}

/** The real-time socket id, sent with requests so the API doesn't echo our own changes back. */
export function setSocketId(id) {
  socketId = id;
}

/** Called with `null` when the session ends (refresh failed). */
export function onSessionEnd(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

async function parse(res) {
  if (res.status === 204) return null;
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    const err = body?.error;
    throw new ApiError(
      res.status,
      err?.code || 'HTTP_ERROR',
      err?.message || `Request failed (${res.status})`,
      err?.details,
    );
  }
  return body;
}

/** Forget the access token and tell the app the session is over (e.g. ended on another device). */
export function endSession() {
  accessToken = null;
  listeners.forEach((fn) => fn(null));
}

/** Exchange the refresh cookie for a new access token. Concurrent callers share one request. */
export function refreshSession() {
  refreshing ??= fetch(`${API_URL}/auth/refresh`, { method: 'POST', credentials: 'include' })
    .then(parse)
    .then((data) => {
      accessToken = data.accessToken;
      return data;
    })
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

export async function api(path, { method = 'GET', body, retry = true } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
  if (socketId) headers['X-Socket-Id'] = socketId;

  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    credentials: 'include',
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  // Expired access token: refresh once and retry.
  if (res.status === 401 && retry && !path.startsWith('/auth/')) {
    try {
      await refreshSession();
    } catch {
      endSession();
      throw new ApiError(401, 'SESSION_EXPIRED', 'Your session has expired. Please log in again.');
    }
    return api(path, { method, body, retry: false });
  }

  return parse(res);
}

export const get = (path) => api(path);
export const post = (path, body = {}) => api(path, { method: 'POST', body });
export const patch = (path, body = {}) => api(path, { method: 'PATCH', body });
export const put = (path, body = {}) => api(path, { method: 'PUT', body });
export const del = (path) => api(path, { method: 'DELETE' });
