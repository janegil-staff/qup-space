// apps/api/src/config/env.js
import { z } from 'zod';

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  MONGODB_URI: z.string().min(1, 'MONGODB_URI is required'),
  JWT_ACCESS_SECRET: z.string().min(32, 'JWT_ACCESS_SECRET must be at least 32 characters'),
  ACCESS_TOKEN_TTL: z.string().default('15m'),
  REFRESH_TOKEN_DAYS: z.coerce.number().int().positive().default(30),
  WEB_URL: z.url().default('http://localhost:3000'),
  CORS_ORIGINS: z.string().default('http://localhost:3000'),
  COOKIE_SAMESITE: z.enum(['lax', 'strict', 'none']).default('lax'),
  SMTP_HOST: z.string().optional().default(''),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_USER: z.string().optional().default(''),
  SMTP_PASS: z.string().optional().default(''),
  EMAIL_FROM: z.string().default('Qup Space <no-reply@qupspace.com>'),
  /** Optional: only needed if you turn on "Enhanced push security" in your Expo account. */
  EXPO_ACCESS_TOKEN: z.string().optional().default(''),
  /** Hour (UTC) after which the daily "due today" pushes go out. 6 = 07:00 in Oslo (winter). */
  DUE_REMINDER_HOUR_UTC: z.coerce.number().int().min(0).max(23).default(6),
  /** Public demo: POST /auth/demo logs visitors in as the demo user; reset every night. */
  DEMO_ENABLED: z
    .enum(['true', 'false'])
    .default('false')
    .transform((v) => v === 'true'),
  /** Hour (UTC) after which the demo data is rebuilt each day. 2 = 03:00 in Oslo (winter). */
  DEMO_RESET_HOUR_UTC: z.coerce.number().int().min(0).max(23).default(2),
  /** Password for the seeded users. Default demo1234 locally; random in production. */
  SEED_PASSWORD: z.string().optional().default(''),
  /** Let `npm run seed` use a database that isn't on this computer (put it in your local .env only). */
  SEED_ALLOW_REMOTE: z
    .enum(['true', 'false'])
    .default('false')
    .transform((v) => v === 'true'),
  PUSH_ENABLED: z
    .enum(['true', 'false'])
    .default('true')
    .transform((v) => v === 'true'),
});

function load() {
  const result = schema.safeParse(process.env);
  if (!result.success) {
    const lines = result.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`);
    throw new Error(`Invalid environment variables:\n${lines.join('\n')}`);
  }
  const env = result.data;
  return Object.freeze({
    ...env,
    isProduction: env.NODE_ENV === 'production',
    isTest: env.NODE_ENV === 'test',
    corsOrigins: env.CORS_ORIGINS.split(',')
      .map((s) => s.trim())
      .filter(Boolean),
  });
}

export const env = load();

/**
 * Settings that work in development but are almost certainly wrong in production.
 * The server prints these at startup; it still starts, so a missing SMTP server
 * doesn't take the whole API down.
 */
export function productionWarnings(e = env) {
  if (!e.isProduction) return [];
  const warnings = [];
  const local = (url) => /localhost|127\.0\.0\.1/.test(url);
  if (!e.SMTP_HOST) warnings.push('SMTP_HOST is empty: emails are only printed to the log.');
  if (local(e.WEB_URL))
    warnings.push('WEB_URL points to localhost: links in emails will not work.');
  if (e.corsOrigins.length === 0 || e.corsOrigins.every(local)) {
    warnings.push('CORS_ORIGINS only allows localhost: the web app will be blocked.');
  }
  if (local(e.MONGODB_URI)) warnings.push('MONGODB_URI points to a local database.');
  if (e.SEED_ALLOW_REMOTE) {
    warnings.push('SEED_ALLOW_REMOTE is on: keep it in your local .env only, not on the server.');
  }
  if (e.COOKIE_SAMESITE === 'none' && e.corsOrigins.some((o) => o.startsWith('http://'))) {
    warnings.push('COOKIE_SAMESITE=none needs HTTPS origins in CORS_ORIGINS.');
  }
  return warnings;
}
