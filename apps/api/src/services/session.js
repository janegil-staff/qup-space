// apps/api/src/services/session.js
// How a login session is handed to the client: web gets an httpOnly cookie, mobile gets JSON.
import { env } from '../config/env.js';
import { PushDevice } from '../models/PushDevice.js';
import { disconnectUser } from '../realtime/socket.js';
import { refreshTokenMaxAgeMs, revokeAllForUser, signAccessToken } from './tokenService.js';

export const REFRESH_COOKIE = 'qs_refresh';

/** The mobile app sends `X-Client: mobile` and keeps the refresh token in SecureStore. */
export function isMobile(req) {
  return req.get('x-client') === 'mobile';
}

export function requestMeta(req) {
  return { userAgent: req.get('user-agent') || '', ip: req.ip || '' };
}

export function cookieOptions() {
  return {
    httpOnly: true,
    secure: env.isProduction || env.COOKIE_SAMESITE === 'none',
    sameSite: env.COOKIE_SAMESITE,
    path: '/api/v1/auth',
  };
}

/** Web gets the refresh token as an httpOnly cookie; mobile gets it in the body. */
export function sendSession(req, res, user, refreshToken, status = 200) {
  const body = { user, accessToken: signAccessToken(user) };
  if (isMobile(req)) {
    body.refreshToken = refreshToken;
  } else {
    res.cookie(REFRESH_COOKIE, refreshToken, {
      ...cookieOptions(),
      maxAge: refreshTokenMaxAgeMs(),
    });
  }
  res.status(status).json(body);
}

export function readRefreshToken(req) {
  return req.body?.refreshToken || req.cookies?.[REFRESH_COOKIE] || null;
}

export function clearRefreshCookie(res) {
  res.clearCookie(REFRESH_COOKIE, cookieOptions());
}

/**
 * Log a user out everywhere: refresh tokens are revoked, older access tokens stop working,
 * push devices are forgotten and open sockets are closed (except `exceptSocketId`, the
 * device that asked, when it gets a new session straight away).
 * Saves the user.
 */
export async function endAllSessions(user, { exceptSocketId = null } = {}) {
  user.invalidateAccessTokens();
  await user.save();
  await Promise.all([revokeAllForUser(user._id), PushDevice.deleteMany({ user: user._id })]);
  await disconnectUser(user._id, 'session:ended', exceptSocketId);
}
