// apps/api/src/utils/crypto.js
import { createHash, randomBytes } from 'node:crypto';

/** URL-safe random token (raw value is sent to the user, only the hash is stored). */
export function randomToken(bytes = 32) {
  return randomBytes(bytes).toString('base64url');
}

export function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}
