// apps/api/tests/account.test.js
// Your own account: profile, password, email change, sessions, export and deletion.
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { Activity } from '../src/models/Activity.js';
import { Membership } from '../src/models/Membership.js';
import { PushDevice } from '../src/models/PushDevice.js';
import { User } from '../src/models/User.js';
import { Workspace } from '../src/models/Workspace.js';
import { sentEmails } from '../src/services/emailService.js';
import { clearDb, startDb, stopDb } from './helpers/db.js';
import { WS, signUp, team } from './helpers/team.js';

const app = createApp();
const ME = '/api/v1/me';

beforeAll(startDb);
afterAll(stopDb);
beforeEach(async () => {
  await clearDb();
  sentEmails.length = 0;
});

/** An access token issued a minute ago, like one an open tab or another phone still has. */
function oldToken(userId) {
  return jwt.sign(
    { sub: userId, iat: Math.floor(Date.now() / 1000) - 60 },
    process.env.JWT_ACCESS_SECRET,
    { issuer: 'qup-space', expiresIn: '15m' },
  );
}

const withToken = (token) => (r) => r.set('Authorization', `Bearer ${token}`);

function login(email, password = 'secret123') {
  return request(app)
    .post('/api/v1/auth/login')
    .set('X-Client', 'mobile')
    .send({ email, password });
}

function linkToken(email) {
  return new URL(email.text.match(/https?:\/\/\S+/)[0]).searchParams.get('token');
}

describe('profile', () => {
  it('updates the name', async () => {
    const kari = await signUp(app, 'Kari');
    const res = await kari.patch(ME, { name: '  Kari Nordmann ' });
    expect(res.status).toBe(200);
    expect(res.body.user.name).toBe('Kari Nordmann');

    const bad = await kari.patch(ME, { name: '' });
    expect(bad.status).toBe(400);
    expect(bad.body.error.details).toHaveProperty('name');
  });

  it('never exposes secrets in the user JSON', async () => {
    const kari = await signUp(app, 'Kari');
    const { body } = await kari.get('/api/v1/auth/me');
    expect(body.user).not.toHaveProperty('tokensValidAfter');
    expect(body.user).not.toHaveProperty('emailChangeTokenHash');
    expect(body.user).not.toHaveProperty('passwordHash');
    expect(body.user.pendingEmail).toBeNull();
    expect(body.user.deletedAt).toBeNull();
  });
});

describe('change password', () => {
  it('rejects a wrong current password', async () => {
    const kari = await signUp(app, 'Kari');
    const res = await kari.post(`${ME}/password`, {
      currentPassword: 'wrong123',
      newPassword: 'better456',
    });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('WRONG_PASSWORD');
    expect(res.body.error.details).toHaveProperty('currentPassword');
  });

  it('changes it, keeps this device logged in and ends every other session', async () => {
    const reg = await request(app)
      .post('/api/v1/auth/register')
      .set('X-Client', 'mobile')
      .send({ name: 'Kari', email: 'kari@example.com', password: 'secret123' });
    const otherPhone = await login('kari@example.com');
    await request(app)
      .post(`${ME}/devices`)
      .use(withToken(otherPhone.body.accessToken))
      .send({ token: 'ExponentPushToken[other-phone]', platform: 'android' });

    const res = await request(app)
      .post(`${ME}/password`)
      .set('X-Client', 'mobile')
      .use(withToken(reg.body.accessToken))
      .send({ currentPassword: 'secret123', newPassword: 'better456' });
    expect(res.status).toBe(200);
    expect(res.body.accessToken).toBeTruthy();
    expect(res.body.refreshToken).toBeTruthy();

    // The new session works.
    const me = await request(app).get('/api/v1/auth/me').use(withToken(res.body.accessToken));
    expect(me.status).toBe(200);

    // Older access tokens and every old refresh token are dead.
    const stale = await request(app)
      .get('/api/v1/auth/me')
      .use(withToken(oldToken(reg.body.user.id)));
    expect(stale.status).toBe(401);
    expect(stale.body.error.code).toBe('SESSION_ENDED');
    for (const refreshToken of [reg.body.refreshToken, otherPhone.body.refreshToken]) {
      const r = await request(app)
        .post('/api/v1/auth/refresh')
        .set('X-Client', 'mobile')
        .send({ refreshToken });
      expect(r.status).toBe(401);
    }

    expect((await login('kari@example.com')).status).toBe(401);
    expect((await login('kari@example.com', 'better456')).status).toBe(200);
    // The logged-out phone stops getting pushes.
    expect(await PushDevice.countDocuments({})).toBe(0);
    expect(sentEmails.at(-1).subject).toBe('Your Qup Space password was changed');
  });
});

describe('log out everywhere', () => {
  it('ends access and refresh tokens on every device', async () => {
    const kari = await signUp(app, 'Kari');
    const phone = await login(kari.user.email);

    expect((await kari.post('/api/v1/auth/logout-all')).status).toBe(204);

    const stale = await request(app)
      .get('/api/v1/auth/me')
      .use(withToken(oldToken(kari.user.id)));
    expect(stale.status).toBe(401);
    const r = await request(app)
      .post('/api/v1/auth/refresh')
      .set('X-Client', 'mobile')
      .send({ refreshToken: phone.body.refreshToken });
    expect(r.status).toBe(401);

    // Logging in again works.
    expect((await login(kari.user.email)).status).toBe(200);
  });
});

describe('change email', () => {
  it('validates the request', async () => {
    const kari = await signUp(app, 'Kari');
    await signUp(app, 'Ola');

    const wrong = await kari.post(`${ME}/email`, {
      email: 'new@example.com',
      password: 'nope1234',
    });
    expect(wrong.status).toBe(400);
    expect(wrong.body.error.code).toBe('WRONG_PASSWORD');

    const same = await kari.post(`${ME}/email`, {
      email: 'KARI@example.com',
      password: 'secret123',
    });
    expect(same.body.error.code).toBe('SAME_EMAIL');

    const taken = await kari.post(`${ME}/email`, {
      email: 'ola@example.com',
      password: 'secret123',
    });
    expect(taken.status).toBe(409);
    expect(taken.body.error.code).toBe('EMAIL_TAKEN');
  });

  it('switches to the new address once it is confirmed', async () => {
    const kari = await signUp(app, 'Kari');
    sentEmails.length = 0;

    const res = await kari.post(`${ME}/email`, { email: 'kari@new.no', password: 'secret123' });
    expect(res.status).toBe(200);
    expect(res.body.user.pendingEmail).toBe('kari@new.no');
    expect(res.body.user.email).toBe('kari@example.com');

    const [confirm, notice] = sentEmails;
    expect(confirm.to).toBe('kari@new.no');
    expect(notice.to).toBe('kari@example.com');
    expect(notice.subject).toBe('Your Qup Space email is being changed');

    // Nothing changes until the link is used.
    expect((await login('kari@example.com')).status).toBe(200);

    const token = linkToken(confirm);
    const done = await request(app).post('/api/v1/auth/confirm-email').send({ token });
    expect(done.status).toBe(200);
    expect(done.body.email).toBe('kari@new.no');

    expect((await login('kari@example.com')).status).toBe(401);
    const fresh = await login('kari@new.no');
    expect(fresh.status).toBe(200);
    expect(fresh.body.user).toMatchObject({
      email: 'kari@new.no',
      emailVerified: true,
      pendingEmail: null,
    });

    const again = await request(app).post('/api/v1/auth/confirm-email').send({ token });
    expect(again.status).toBe(400);
  });

  it('can be cancelled', async () => {
    const kari = await signUp(app, 'Kari');
    await kari.post(`${ME}/email`, { email: 'kari@new.no', password: 'secret123' });
    const token = linkToken(sentEmails.find((e) => e.to === 'kari@new.no'));

    const res = await kari.del(`${ME}/email`);
    expect(res.status).toBe(200);
    expect(res.body.user.pendingEmail).toBeNull();

    const late = await request(app).post('/api/v1/auth/confirm-email').send({ token });
    expect(late.status).toBe(400);
  });

  it('refuses the link if someone took the address in the meantime', async () => {
    const kari = await signUp(app, 'Kari');
    await kari.post(`${ME}/email`, { email: 'taken@example.com', password: 'secret123' });
    const token = linkToken(sentEmails.find((e) => e.to === 'taken@example.com'));
    await signUp(app, 'Taken');

    const res = await request(app).post('/api/v1/auth/confirm-email').send({ token });
    expect(res.status).toBe(409);
  });
});

describe('export', () => {
  it('returns your account, workspaces, tasks and comments as a download', async () => {
    const t = await team(app, { Kari: 'member' });
    const base = `${WS}/${t.id}`;
    const project = (await t.owner.post(`${base}/projects`, { name: 'Website' })).body.project;
    const task = (
      await t.owner.post(`${base}/projects/${project.id}/tasks`, {
        title: 'Hero section',
        assignees: [t.kari.user.id],
      })
    ).body.task;
    await t.kari.post(`${base}/tasks/${task.id}/comments`, { body: 'On it' });

    const res = await t.kari.get(`${ME}/export`);
    expect(res.status).toBe(200);
    expect(res.headers['content-disposition']).toMatch(/attachment; filename="qup-space-export-/);
    expect(res.body.account).toMatchObject({ name: 'Kari', email: 'kari@example.com' });
    expect(res.body.workspaces.map((w) => [w.name, w.role])).toEqual(
      expect.arrayContaining([['Qup DA', 'member']]),
    );
    expect(res.body.tasksAssigned).toEqual([
      expect.objectContaining({
        key: task.key,
        title: 'Hero section',
        project: 'Website',
        status: 'Backlog', // new tasks go to the first to-do column, shown by name
      }),
    ]);
    expect(res.body.tasksCreated).toEqual([]);
    expect(res.body.comments).toEqual([
      expect.objectContaining({ task: `${task.key} Hero section`, body: 'On it' }),
    ]);
    expect(JSON.stringify(res.body)).not.toMatch(/passwordHash|tokenHash/);
  });
});

describe('delete account', () => {
  /** Owner owns a personal workspace (alone) and "Qup DA" (with Mia, Kari and a guest). */
  async function setup() {
    const t = await team(app, { Mia: 'member', Kari: 'admin', Gus: 'guest' });
    const base = `${WS}/${t.id}`;
    const project = (await t.owner.post(`${base}/projects`, { name: 'Website' })).body.project;
    const task = (
      await t.owner.post(`${base}/projects/${project.id}/tasks`, {
        title: 'Hero',
        assignees: [t.kari.user.id],
      })
    ).body.task;
    // Adding themselves writes an "assignees" history entry with their name in it.
    const patched = await t.owner.patch(`${base}/tasks/${task.id}`, {
      assignees: [t.kari.user.id, t.owner.user.id],
    });
    expect(patched.status).toBe(200);
    await t.owner.post(`${base}/tasks/${task.id}/comments`, { body: 'Looks good' });
    await t.owner.post(`${ME}/devices`, { token: 'ExponentPushToken[owner]', platform: 'ios' });
    return { ...t, base, project, task, taskUrl: `${base}/tasks/${task.id}` };
  }

  it('shows what will happen to the workspaces you own', async () => {
    const { owner } = await setup();
    const res = await owner.get(`${ME}/deletion-plan`);
    expect(res.status).toBe(200);
    expect(res.body.workspaces).toEqual([
      { workspace: expect.objectContaining({ name: "Owner's workspace" }), action: 'delete' },
      {
        workspace: expect.objectContaining({ name: 'Qup DA' }),
        action: 'transfer',
        // An admin wins over a member who joined earlier.
        newOwner: expect.objectContaining({ name: 'Kari' }),
      },
    ]);
  });

  it('needs the right password', async () => {
    const { owner } = await setup();
    const res = await owner.post(`${ME}/delete`, { password: 'wrong123' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('WRONG_PASSWORD');
    expect(await User.exists({ email: 'owner@example.com' })).toBeTruthy();
  });

  it('hands over or deletes workspaces and removes every personal detail', async () => {
    const { owner, kari, id, taskUrl } = await setup();
    const ownerId = owner.user.id;
    const personal = await Workspace.findOne({ owner: ownerId, name: "Owner's workspace" });
    sentEmails.length = 0;

    const res = await owner.post(`${ME}/delete`, { password: 'secret123' });
    expect(res.status).toBe(204);

    // Workspaces: Qup DA goes to Kari (admin), the personal one is gone.
    expect(await Workspace.exists({ _id: personal._id })).toBeNull();
    const qup = await kari.get(`${WS}/${id}`);
    expect(qup.body.workspace.role).toBe('owner');
    expect(String((await Workspace.findById(id)).owner)).toBe(kari.user.id);
    expect(await Membership.countDocuments({ user: ownerId })).toBe(0);

    // Their work stays, credited to "Deleted user"; they're no longer assigned.
    const task = await kari.get(taskUrl);
    expect(task.body.task.assignees.map((a) => a.id)).toEqual([kari.user.id]);
    const comments = await kari.get(`${taskUrl}/comments`);
    expect(comments.body.comments[0].author.name).toBe('Deleted user');
    const history = await Activity.find({ type: 'assignees' }).lean();
    const names = history.flatMap((a) => a.data.added.map((x) => x.name));
    expect(names).toContain('Deleted user');
    expect(names).not.toContain('Owner');

    // The account is anonymous and can't be used.
    const user = await User.findById(ownerId);
    expect(user.name).toBe('Deleted user');
    expect(user.email).not.toContain('owner@example.com');
    expect(user.deletedAt).toBeTruthy();
    expect(await PushDevice.countDocuments({ user: ownerId })).toBe(0);
    expect((await owner.get('/api/v1/auth/me')).status).toBe(401);
    expect((await login('owner@example.com')).status).toBe(401);

    // A goodbye email went to the old address, and the address can be used again.
    expect(sentEmails).toEqual([
      expect.objectContaining({
        to: 'owner@example.com',
        subject: 'Your Qup Space account was deleted',
      }),
    ]);
    const again = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'Owner', email: 'owner@example.com', password: 'secret123' });
    expect(again.status).toBe(201);
  });

  it('deletes a workspace where only guests are left', async () => {
    const t = await team(app, { Gus: 'guest' });
    const res = await t.owner.get(`${ME}/deletion-plan`);
    expect(res.body.workspaces.find((w) => w.workspace.name === 'Qup DA').action).toBe('delete');

    await t.owner.post(`${ME}/delete`, { password: 'secret123' });
    expect(await Workspace.exists({ _id: t.id })).toBeNull();
    expect((await t.gus.get(`${WS}/${t.id}`)).status).toBe(404);
  });
});
