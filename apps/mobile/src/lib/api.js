// apps/mobile/src/lib/api.js
// Fetch wrapper for the Qup Space API. Mobile keeps the refresh token in SecureStore
// and sends `X-Client: mobile`, so the API returns it in the JSON body instead of a cookie.
import { getItem, removeItem, setItem } from './storage';

export const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:4000/api/v1';
/** The website, for the privacy policy, terms and data export. */
export const WEB_URL = (process.env.EXPO_PUBLIC_WEB_URL || 'https://space.qupda.com').replace(
  /\/$/,
  '',
);
const REFRESH_KEY = 'qs.refreshToken';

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

export const getAccessToken = () => accessToken;
export const setSocketId = (id) => {
  socketId = id;
};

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

function baseHeaders() {
  const headers = { 'X-Client': 'mobile' };
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
  if (socketId) headers['X-Socket-Id'] = socketId;
  return headers;
}

/** Store the tokens from a login/register/refresh response. */
export async function saveSession(data) {
  accessToken = data.accessToken;
  if (data.refreshToken) await setItem(REFRESH_KEY, data.refreshToken);
}

/** Forget the session locally and tell the app (e.g. it was ended on another device). */
export async function endSession() {
  await clearSession();
  listeners.forEach((fn) => fn());
}

export async function clearSession() {
  accessToken = null;
  await removeItem(REFRESH_KEY);
}

export function hasStoredSession() {
  return getItem(REFRESH_KEY).then(Boolean);
}

/** Exchange the stored refresh token for new tokens. Concurrent callers share one request. */
export function refreshSession() {
  refreshing ??= (async () => {
    const refreshToken = await getItem(REFRESH_KEY);
    if (!refreshToken) throw new ApiError(401, 'NO_REFRESH_TOKEN', 'Not logged in');
    const res = await fetch(`${API_URL}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Client': 'mobile' },
      body: JSON.stringify({ refreshToken }),
    });
    const data = await parse(res);
    await saveSession(data);
    return data;
  })().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

export async function api(path, { method = 'GET', body, retry = true } = {}) {
  const headers = baseHeaders();
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'NETWORK', 'Could not reach Qup Space. Check your connection.');
  }

  if (res.status === 401 && retry && !path.startsWith('/auth/')) {
    try {
      await refreshSession();
    } catch {
      await endSession();
      throw new ApiError(401, 'SESSION_EXPIRED', 'Your session has expired. Please log in again.');
    }
    return api(path, { method, body, retry: false });
  }
  return parse(res);
}

export const get = (path) => api(path);
export const post = (path, body = {}) => api(path, { method: 'POST', body });
export const patch = (path, body = {}) => api(path, { method: 'PATCH', body });
export const del = (path) => api(path, { method: 'DELETE' });
