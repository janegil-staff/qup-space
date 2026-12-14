// apps/api/src/middleware/rateLimit.js
import { rateLimit } from 'express-rate-limit';
import { env } from '../config/env.js';

function limiter(windowMinutes, limit) {
  return rateLimit({
    windowMs: windowMinutes * 60 * 1000,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    skip: () => env.isTest,
    handler: (_req, res) =>
      res.status(429).json({
        error: { code: 'RATE_LIMITED', message: 'Too many attempts, please try again later' },
      }),
  });
}

/** Login, register, refresh: generous enough for real use, slows brute force. */
export const authLimiter = limiter(15, 50);

/** Emails (forgot password, resend verification): stricter. */
export const emailLimiter = limiter(60, 5);

/** Workspace invites: enough to invite a whole team, not enough to spam. */
export const inviteLimiter = limiter(60, 50);

/** Search runs as you type (debounced in the apps): a few requests a second at most. */
export const searchLimiter = limiter(1, 120);
