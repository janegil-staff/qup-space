// apps/api/tests/auth.test.js
// Full auth flows against an in-memory MongoDB.
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { RefreshToken } from '../src/models/RefreshToken.js';
import { User } from '../src/models/User.js';
import { sentEmails } from '../src/services/emailService.js';
import { clearDb, startDb, stopDb } from './helpers/db.js';

const app = createApp();
const API = '/api/v1/auth';
const jan = { name: 'Jan Egil', email: 'jan@example.com', password: 'secret123' };

beforeAll(startDb);
afterAll(stopDb);
beforeEach(async () => {
  await clearDb();
  sentEmails.length = 0;
});

/** Pull the token out of the last email's link. */
function tokenFromLastEmail() {
  const text = sentEmails.at(-1).text;
  return new URL(text.match(/https?:\/\/\S+/)[0]).searchParams.get('token');
}

function refreshCookie(res) {
  return (res.headers['set-cookie'] || []).find((c) => c.startsWith('qs_refresh='));
}

async function registerWeb(user = jan) {
  return request(app).post(`${API}/register`).send(user);
}

async function registerMobile(user = jan) {
  return request(app).post(`${API}/register`).set('X-Client', 'mobile').send(user);
}

describe('register', () => {
  it('creates the user, returns an access token and sets the refresh cookie', async () => {
    const res = await registerWeb();
    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({
      name: 'Jan Egil',
      email: 'jan@example.com',
      emailVerified: false,
    });
    expect(res.body.user.id).toBeTypeOf('string');
    expect(res.body.user.passwordHash).toBeUndefined();
    expect(res.body.accessToken).toBeTypeOf('string');
    expect(res.body.refreshToken).toBeUndefined();

    const cookie = refreshCookie(res);
    expect(cookie).toMatch(/HttpOnly/);
    expect(cookie).toMatch(/Path=\/api\/v1\/auth/);
  });

  it('returns the refresh token in the body for mobile', async () => {
    const res = await registerMobile();
    expect(res.body.refreshToken).toBeTypeOf('string');
    expect(refreshCookie(res)).toBeUndefined();
  });

  it('sends a verification email', async () => {
    await registerWeb();
    expect(sentEmails).toHaveLength(1);
    expect(sentEmails[0].to).toBe('jan@example.com');
    expect(sentEmails[0].text).toContain('http://localhost:3000/verify-email?token=');
  });

  it('stores a bcrypt hash, never the password', async () => {
    await registerWeb();
    const user = await User.findOne({ email: jan.email }).select('+passwordHash');
    expect(user.passwordHash).toMatch(/^\$2[aby]\$12\$/);
  });

  it('rejects a duplicate email, case-insensitively', async () => {
    await registerWeb();
    const res = await registerWeb({ ...jan, email: 'JAN@example.com' });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EMAIL_TAKEN');
  });
});

describe('login', () => {
  beforeEach(() => registerWeb());

  it('logs in with the right password', async () => {
    const res = await request(app)
      .post(`${API}/login`)
      .send({ email: jan.email, password: jan.password });
    expect(res.status).toBe(200);
    expect(res.body.accessToken).toBeTypeOf('string');
    expect(refreshCookie(res)).toBeDefined();
  });

  it('gives the same error for a wrong password and an unknown email', async () => {
    const wrong = await request(app)
      .post(`${API}/login`)
      .send({ email: jan.email, password: 'nope1234' });
    const unknown = await request(app)
      .post(`${API}/login`)
      .send({ email: 'x@example.com', password: 'nope1234' });
    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(wrong.body).toEqual(unknown.body);
    expect(wrong.body.error.code).toBe('INVALID_CREDENTIALS');
  });
});

describe('me', () => {
  it('returns the current user with a valid access token', async () => {
    const { body } = await registerWeb();
    const res = await request(app)
      .get(`${API}/me`)
      .set('Authorization', `Bearer ${body.accessToken}`);
    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe(jan.email);
  });

  it('rejects an invalid token', async () => {
    const res = await request(app).get(`${API}/me`).set('Authorization', 'Bearer nope');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_TOKEN');
  });
});

describe('refresh (web cookie)', () => {
  it('rotates the refresh token and returns a new access token', async () => {
    const agent = request.agent(app);
    await agent.post(`${API}/register`).send(jan);

    const res = await agent.post(`${API}/refresh`);
    expect(res.status).toBe(200);
    expect(res.body.accessToken).toBeTypeOf('string');
    expect(refreshCookie(res)).toBeDefined();

    // The agent now holds the new cookie, so refreshing again works.
    expect((await agent.post(`${API}/refresh`)).status).toBe(200);
  });

  it('fails without a token', async () => {
    const res = await request(app).post(`${API}/refresh`);
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('NO_REFRESH_TOKEN');
  });
});

describe('refresh (mobile body)', () => {
  it('rotates and detects reuse of an old token', async () => {
    const { body } = await registerMobile();
    const first = body.refreshToken;

    const rotated = await request(app)
      .post(`${API}/refresh`)
      .set('X-Client', 'mobile')
      .send({ refreshToken: first });
    expect(rotated.status).toBe(200);
    const second = rotated.body.refreshToken;
    expect(second).not.toBe(first);

    // Someone replays the old token → the whole family is revoked.
    const replay = await request(app)
      .post(`${API}/refresh`)
      .set('X-Client', 'mobile')
      .send({ refreshToken: first });
    expect(replay.status).toBe(401);
    expect(replay.body.error.code).toBe('REFRESH_TOKEN_REUSED');

    // ...so even the newest token no longer works.
    const afterReuse = await request(app)
      .post(`${API}/refresh`)
      .set('X-Client', 'mobile')
      .send({ refreshToken: second });
    expect(afterReuse.status).toBe(401);
  });
});

describe('logout', () => {
  it('revokes the refresh token', async () => {
    const { body } = await registerMobile();
    const out = await request(app).post(`${API}/logout`).send({ refreshToken: body.refreshToken });
    expect(out.status).toBe(204);

    const res = await request(app).post(`${API}/refresh`).send({ refreshToken: body.refreshToken });
    expect(res.status).toBe(401);
  });

  it('logout-all signs out every device', async () => {
    const { body } = await registerMobile();
    const login2 = await request(app)
      .post(`${API}/login`)
      .set('X-Client', 'mobile')
      .send({ email: jan.email, password: jan.password });

    const out = await request(app)
      .post(`${API}/logout-all`)
      .set('Authorization', `Bearer ${body.accessToken}`);
    expect(out.status).toBe(204);

    expect(await RefreshToken.countDocuments({ revokedAt: null })).toBe(0);
    const res = await request(app)
      .post(`${API}/refresh`)
      .send({ refreshToken: login2.body.refreshToken });
    expect(res.status).toBe(401);
  });
});

describe('email verification', () => {
  it('verifies with the emailed token, and the link keeps working until it expires', async () => {
    await registerWeb();
    const token = tokenFromLastEmail();

    const res = await request(app).post(`${API}/verify-email`).send({ token });
    expect(res.status).toBe(200);
    expect(res.body.user.emailVerified).toBe(true);

    // Opening the same link again (two tabs, a double click) still answers "verified".
    const again = await request(app).post(`${API}/verify-email`).send({ token });
    expect(again.status).toBe(200);
    expect(again.body.user.emailVerified).toBe(true);
    expect(again.body.user.emailVerifiedAt).toBe(res.body.user.emailVerifiedAt);
  });

  it('rejects an expired token', async () => {
    await registerWeb();
    const token = tokenFromLastEmail();
    await User.updateOne(
      { email: jan.email },
      { emailVerificationExpires: new Date(Date.now() - 1000) },
    );

    const res = await request(app).post(`${API}/verify-email`).send({ token });
    expect(res.status).toBe(400);
  });

  it('resends a new link', async () => {
    const { body } = await registerWeb();
    const res = await request(app)
      .post(`${API}/resend-verification`)
      .set('Authorization', `Bearer ${body.accessToken}`);
    expect(res.status).toBe(200);
    expect(sentEmails).toHaveLength(2);
  });
});

describe('password reset', () => {
  beforeEach(() => registerMobile());

  it('answers the same for known and unknown emails', async () => {
    const known = await request(app).post(`${API}/forgot-password`).send({ email: jan.email });
    const unknown = await request(app)
      .post(`${API}/forgot-password`)
      .send({ email: 'x@example.com' });
    expect(known.status).toBe(200);
    expect(known.body).toEqual(unknown.body);
    // Only the real account got an email (1 verification + 1 reset).
    expect(sentEmails.map((e) => e.subject)).toEqual([
      'Verify your email for Qup Space',
      'Reset your Qup Space password',
    ]);
  });

  it('resets the password, signs out all devices and lets the new password log in', async () => {
    await request(app).post(`${API}/forgot-password`).send({ email: jan.email });
    const token = tokenFromLastEmail();

    const res = await request(app)
      .post(`${API}/reset-password`)
      .send({ token, password: 'newpass456' });
    expect(res.status).toBe(200);

    expect(await RefreshToken.countDocuments({ revokedAt: null })).toBe(0);

    const oldLogin = await request(app)
      .post(`${API}/login`)
      .send({ email: jan.email, password: jan.password });
    expect(oldLogin.status).toBe(401);
    const newLogin = await request(app)
      .post(`${API}/login`)
      .send({ email: jan.email, password: 'newpass456' });
    expect(newLogin.status).toBe(200);
    expect(newLogin.body.user.emailVerified).toBe(true);

    const reuse = await request(app)
      .post(`${API}/reset-password`)
      .send({ token, password: 'another789' });
    expect(reuse.status).toBe(400);
  });

  it('enforces password rules on reset', async () => {
    const res = await request(app)
      .post(`${API}/reset-password`)
      .send({ token: 'x', password: 'short' });
    expect(res.status).toBe(400);
    expect(res.body.error.details.password).toMatch(/at least 8/);
  });
});
