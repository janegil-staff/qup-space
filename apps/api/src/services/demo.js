// apps/api/src/services/demo.js
// The public demo account: who it is, and when its data is rebuilt.
import { randomBytes } from 'node:crypto';
import { env } from '../config/env.js';
import { DEMO_EMAIL, DEMO_PASSWORD } from '../seed/content.js';

export { DEMO_EMAIL };

/** True for the shared demo user while the public demo is on. */
export function isDemoUser(user, e = env) {
  return Boolean(e.DEMO_ENABLED && user?.email === DEMO_EMAIL);
}

/**
 * Password for the seeded users: SEED_PASSWORD if set, else demo1234 locally. In production
 * it is random, so nobody can log in as the demo user except through POST /auth/demo.
 */
export function seedPassword(e = env) {
  if (e.SEED_PASSWORD) return e.SEED_PASSWORD;
  return e.isProduction ? randomBytes(24).toString('base64url') : DEMO_PASSWORD;
}

/**
 * Whether the nightly rebuild is due: once a day, after `hour` UTC, unless the demo was already
 * (re)built since then. `builtAt` is when the demo user document was inserted (its ObjectId
 * time; createdAt is backdated on purpose), so restarts and deploys don't trigger extra resets.
 */
export function demoResetDue(now, builtAt, hour) {
  const resetAt = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), hour);
  const latest = now.getTime() >= resetAt ? resetAt : resetAt - 24 * 60 * 60 * 1000;
  return !builtAt || builtAt.getTime() < latest;
}
