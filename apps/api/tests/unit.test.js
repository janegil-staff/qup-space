// apps/api/tests/unit.test.js
// Tests that need no database.
import mongoose from 'mongoose';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { User } from '../src/models/User.js';
import { env, productionWarnings } from '../src/config/env.js';
import { ORDER_STEP, orderBetween } from '../src/services/ordering.js';
import { suggestKey } from '../src/services/projectService.js';
import { signAccessToken, verifyAccessToken } from '../src/services/tokenService.js';
import { personalWorkspaceName, slugify } from '../src/services/workspaceService.js';
import { randomToken, sha256 } from '../src/utils/crypto.js';

const app = createApp();

describe('access tokens', () => {
  it('round-trips the user id', () => {
    const id = new mongoose.Types.ObjectId();
    const token = signAccessToken({ _id: id });
    expect(verifyAccessToken(token)).toBe(id.toString());
  });

  it('rejects tampered tokens', () => {
    const token = signAccessToken({ _id: new mongoose.Types.ObjectId() });
    expect(() => verifyAccessToken(`${token}x`)).toThrow(/Invalid access token/);
  });
});

describe('crypto helpers', () => {
  it('makes unique url-safe tokens and stable hashes', () => {
    const a = randomToken();
    expect(a).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(randomToken()).not.toBe(a);
    expect(sha256('x')).toBe(sha256('x'));
    expect(sha256('x')).toHaveLength(64);
  });
});

describe('app without database', () => {
  it('serves /health', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('returns JSON 404 for unknown routes', async () => {
    const res = await request(app).get('/api/v1/nope');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('ROUTE_NOT_FOUND');
  });

  it('validates before touching the database', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({ email: 'bad' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details).toMatchObject({
      name: 'Name is required',
      email: 'Enter a valid email address',
      password: 'Password is required',
    });
  });

  it('rejects malformed JSON', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email":');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_JSON');
  });

  it('requires a bearer token for /me', async () => {
    const res = await request(app).get('/api/v1/auth/me');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('NO_TOKEN');
  });

  it('sets security headers and CORS for the web app', async () => {
    const res = await request(app).get('/health').set('Origin', 'http://localhost:3000');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['access-control-allow-origin']).toBe('http://localhost:3000');
    expect(res.headers['access-control-allow-credentials']).toBe('true');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });
});

describe('workspace helpers', () => {
  it('slugifies names, including Norwegian letters', () => {
    expect(slugify('Qup DA')).toBe('qup-da');
    expect(slugify('Ølstue på Ærø')).toBe('olstue-pa-aero');
    expect(slugify('Café & Co!!')).toBe('cafe-co');
    expect(slugify('🚀🚀')).toBe('workspace');
    expect(slugify('a'.repeat(80))).toHaveLength(40);
  });

  it('names the personal workspace after the first name', () => {
    expect(personalWorkspaceName({ name: 'Jan Egil Staff' })).toBe("Jan's workspace");
  });
});

describe('workspace routes without database', () => {
  it('require login', async () => {
    const res = await request(app).get('/api/v1/workspaces');
    expect(res.status).toBe(401);
  });

  it('require login to accept invites', async () => {
    const res = await request(app).post('/api/v1/invites/accept').send({ token: 'x' });
    expect(res.status).toBe(401);
  });
});

describe('task ordering', () => {
  it('places tasks between, before, after and alone', () => {
    expect(orderBetween(null, null)).toBe(ORDER_STEP);
    expect(orderBetween(1024, null)).toBe(1024 + ORDER_STEP);
    expect(orderBetween(null, 1024)).toBe(1024 - ORDER_STEP);
    expect(orderBetween(1024, 2048)).toBe(1536);
  });

  it('asks for a rebalance when the gap is too small', () => {
    expect(orderBetween(1, 1 + 1e-9)).toBeNull();
  });

  it('survives many inserts in the same gap before needing a rebalance', () => {
    let below = 2048;
    let inserts = 0;
    for (let o = orderBetween(1024, below); o !== null; o = orderBetween(1024, below)) {
      below = o;
      inserts++;
    }
    expect(inserts).toBeGreaterThan(25);
  });
});

describe('project keys', () => {
  it('suggests keys from names', () => {
    expect(suggestKey('Marketing')).toBe('MAR');
    expect(suggestKey('Qup Website')).toBe('QW');
    expect(suggestKey('Økonomi')).toBe('OKO');
    expect(suggestKey('2026 plan')).toBe('P2P');
    expect(suggestKey('!')).toBe('PX');
    expect(suggestKey('One Two Three Four Five')).toBe('OTTF');
  });

  it('always produces a valid key', () => {
    for (const name of ['a', 'Å', '42', 'x y', '🚀', 'Hello-world 2']) {
      expect(suggestKey(name)).toMatch(/^[A-Z][A-Z0-9]{1,5}$/);
    }
  });
});

describe('productionWarnings', () => {
  const prod = {
    ...env,
    isProduction: true,
    SMTP_HOST: 'smtp.resend.com',
    WEB_URL: 'https://qupspace.com',
    MONGODB_URI: 'mongodb+srv://user:pass@cluster0.mongodb.net/qup-space',
    COOKIE_SAMESITE: 'lax',
    corsOrigins: ['https://qupspace.com'],
  };

  it('is quiet outside production', () => {
    expect(productionWarnings({ ...prod, isProduction: false, SMTP_HOST: '' })).toEqual([]);
  });

  it('is quiet for a complete production setup', () => {
    expect(productionWarnings(prod)).toEqual([]);
  });

  it('flags the usual mistakes', () => {
    const warnings = productionWarnings({
      ...prod,
      SMTP_HOST: '',
      WEB_URL: 'http://localhost:3000',
      MONGODB_URI: 'mongodb://127.0.0.1:27017/qup-space',
      corsOrigins: ['http://localhost:3000'],
      COOKIE_SAMESITE: 'none',
    });
    expect(warnings).toHaveLength(5);
  });
});

describe('session cut-off', () => {
  it('accepts every token until sessions are ended', () => {
    const user = new User({ name: 'Kari', email: 'kari@example.com', passwordHash: 'x' });
    expect(user.acceptsTokenIssuedAt(Date.now() - 3_600_000)).toBe(true);
  });

  it('rejects older tokens but keeps one issued in the same second', () => {
    const user = new User({ name: 'Kari', email: 'kari@example.com', passwordHash: 'x' });
    user.invalidateAccessTokens();
    const cut = user.tokensValidAfter.getTime();
    expect(cut % 1000).toBe(0);
    expect(user.acceptsTokenIssuedAt(cut - 1000)).toBe(false);
    expect(user.acceptsTokenIssuedAt(cut)).toBe(true);
    // jsonwebtoken writes `iat` in whole seconds, so a token signed right now passes.
    expect(user.acceptsTokenIssuedAt(Math.floor(Date.now() / 1000) * 1000)).toBe(true);
  });

  it('rejects everything for a deleted account', () => {
    const user = new User({ name: 'Kari', email: 'kari@example.com', passwordHash: 'x' });
    user.deletedAt = new Date();
    expect(user.acceptsTokenIssuedAt(Date.now())).toBe(false);
  });

  it('hides the cut-off and email-change secrets from JSON', () => {
    const user = new User({ name: 'Kari', email: 'kari@example.com', passwordHash: 'x' });
    user.invalidateAccessTokens();
    user.emailChangeTokenHash = 'secret';
    const json = user.toJSON();
    expect(json).not.toHaveProperty('tokensValidAfter');
    expect(json).not.toHaveProperty('emailChangeTokenHash');
    expect(json.pendingEmail).toBeNull();
  });
});
