// apps/api/src/services/tokenService.js
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { RefreshToken } from '../models/RefreshToken.js';
import { AppError } from '../utils/AppError.js';
import { randomToken, sha256 } from '../utils/crypto.js';

const ISSUER = 'qup-space';
const DAY_MS = 24 * 60 * 60 * 1000;

export function signAccessToken(user) {
  return jwt.sign({ sub: user._id.toString() }, env.JWT_ACCESS_SECRET, {
    expiresIn: env.ACCESS_TOKEN_TTL,
    issuer: ISSUER,
  });
}

/** Returns the user id, or throws 401. */
export function verifyAccessToken(token) {
  return readAccessToken(token).userId;
}

/** Returns `{ userId, issuedAt }` (issuedAt in ms), or throws 401. */
export function readAccessToken(token) {
  try {
    const payload = jwt.verify(token, env.JWT_ACCESS_SECRET, { issuer: ISSUER });
    return { userId: payload.sub, issuedAt: payload.iat * 1000 };
  } catch (err) {
    const expired = err?.name === 'TokenExpiredError';
    throw AppError.unauthorized(
      expired ? 'Access token expired' : 'Invalid access token',
      expired ? 'TOKEN_EXPIRED' : 'INVALID_TOKEN',
    );
  }
}

export function refreshTokenMaxAgeMs() {
  return env.REFRESH_TOKEN_DAYS * DAY_MS;
}

/** Create and store a new refresh token. Returns the raw token. */
export async function issueRefreshToken(userId, meta = {}, family = randomToken(16)) {
  const raw = randomToken(48);
  await RefreshToken.create({
    user: userId,
    tokenHash: sha256(raw),
    family,
    expiresAt: new Date(Date.now() + refreshTokenMaxAgeMs()),
    userAgent: (meta.userAgent || '').slice(0, 300),
    ip: meta.ip || '',
  });
  return raw;
}

/**
 * Exchange a refresh token for a new one (rotation).
 * Reusing an already-rotated token revokes every token in its family.
 * Returns `{ userId, refreshToken }`.
 */
export async function rotateRefreshToken(raw, meta = {}) {
  if (!raw) throw AppError.unauthorized('Missing refresh token', 'NO_REFRESH_TOKEN');

  const record = await RefreshToken.findOne({ tokenHash: sha256(raw) });
  if (!record || record.expiresAt <= new Date()) {
    throw AppError.unauthorized('Invalid refresh token', 'INVALID_REFRESH_TOKEN');
  }

  if (record.revokedAt) {
    await RefreshToken.updateMany(
      { family: record.family, revokedAt: null },
      { $set: { revokedAt: new Date() } },
    );
    throw AppError.unauthorized(
      'Refresh token reused; please log in again',
      'REFRESH_TOKEN_REUSED',
    );
  }

  const next = await issueRefreshToken(record.user, meta, record.family);
  record.revokedAt = new Date();
  record.replacedByHash = sha256(next);
  await record.save();

  return { userId: record.user.toString(), refreshToken: next };
}

export async function revokeRefreshToken(raw) {
  if (!raw) return;
  await RefreshToken.updateOne(
    { tokenHash: sha256(raw), revokedAt: null },
    { $set: { revokedAt: new Date() } },
  );
}

export async function revokeAllForUser(userId) {
  await RefreshToken.updateMany(
    { user: userId, revokedAt: null },
    { $set: { revokedAt: new Date() } },
  );
}
