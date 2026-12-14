// apps/api/tests/demo.test.js
// The public demo (DEMO_ENABLED=true) against an in-memory MongoDB.
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

// Must be set before the app (and its env) is imported.
vi.hoisted(() => {
  process.env.DEMO_ENABLED = 'true';
});

const { createApp } = await import('../src/app.js');
const { runDemoReset } = await import('../src/jobs/demoReset.js');
const { Project } = await import('../src/models/Project.js');
const { PushDevice } = await import('../src/models/PushDevice.js');
const { Workspace } = await import('../src/models/Workspace.js');
const { DEMO_EMAIL } = await import('../src/services/demo.js');
const { sentEmails } = await import('../src/services/emailService.js');
const { clearDb, startDb, stopDb } = await import('./helpers/db.js');
const { WS, signUp } = await import('./helpers/team.js');

const app = createApp();

beforeAll(startDb);
afterAll(stopDb);
beforeEach(async () => {
  await clearDb();
  sentEmails.length = 0;
});

/** Log in as the demo user (mobile style, so the refresh token comes back in the body). */
async function demoLogin() {
  const res = await request(app).post('/api/v1/auth/demo').set('X-Client', 'mobile');
  expect(res.status).toBe(200);
  const auth = (r) => r.set('Authorization', `Bearer ${res.body.accessToken}`);
  return {
    res,
    user: res.body.user,
    get: (url) => auth(request(app).get(url)),
    post: (url, body = {}) => auth(request(app).post(url)).send(body),
    patch: (url, body = {}) => auth(request(app).patch(url)).send(body),
    del: (url) => auth(request(app).delete(url)),
  };
}

describe('demo login', () => {
  it('creates the demo data on first use and logs in without a password', async () => {
    const demo = await demoLogin();
    expect(demo.user).toMatchObject({ email: DEMO_EMAIL, demo: true });
    expect(demo.res.body.refreshToken).toBeTruthy();

    const workspaces = (await demo.get(WS)).body.workspaces;
    expect(workspaces.map((w) => w.name)).toContain('Northwind Studio');
    expect(await Project.countDocuments()).toBeGreaterThanOrEqual(8);
  });

  it('reuses the same demo for the next visitor', async () => {
    const first = await demoLogin();
    const second = await demoLogin();
    expect(second.user.id).toBe(first.user.id);
    expect(await Workspace.countDocuments({ slug: 'northwind-studio-demo' })).toBe(1);
  });

  it('does not mark normal users as demo', async () => {
    const kari = await signUp(app, 'Kari');
    expect(kari.user.demo).toBeUndefined();
    expect((await kari.patch('/api/v1/me', { name: 'Kari N' })).status).toBe(200);
  });
});

describe('demo guards', () => {
  it('blocks account changes that would spoil the demo', async () => {
    const demo = await demoLogin();
    const blocked = [
      await demo.patch('/api/v1/me', { name: 'Hacked' }),
      await demo.post('/api/v1/me/password', { currentPassword: 'x', newPassword: 'abc12345' }),
      await demo.post('/api/v1/me/email', { email: 'me@example.com', password: 'x' }),
      await demo.post('/api/v1/me/delete', { password: 'x' }),
      await demo.post('/api/v1/auth/logout-all'),
    ];
    for (const res of blocked) {
      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('DEMO_READ_ONLY');
    }
  });

  it('blocks invites, deleting and giving away workspaces, and removing people', async () => {
    const demo = await demoLogin();
    const ws = (await demo.get(WS)).body.workspaces.find((w) => w.name === 'Northwind Studio');
    const members = (await demo.get(`${WS}/${ws.id}/members`)).body.members;
    const other = members.find((m) => m.id !== demo.user.id);

    const blocked = [
      await demo.post(`${WS}/${ws.id}/invites`, { email: 'friend@example.com', role: 'member' }),
      await demo.del(`${WS}/${ws.id}`),
      await demo.post(`${WS}/${ws.id}/transfer-ownership`, { userId: other.id }),
      await demo.del(`${WS}/${ws.id}/members/${other.id}`),
    ];
    for (const res of blocked) expect(res.status).toBe(403);
    expect(sentEmails).toHaveLength(0);
  });

  it('still lets visitors work: tasks, comments, new projects', async () => {
    const demo = await demoLogin();
    const ws = (await demo.get(WS)).body.workspaces.find((w) => w.name === 'Northwind Studio');
    const project = (await demo.post(`${WS}/${ws.id}/projects`, { name: 'Visitor project' })).body
      .project;
    const task = await demo.post(`${WS}/${ws.id}/projects/${project.id}/tasks`, {
      title: 'Try things out',
    });
    expect(task.status).toBe(201);
  });

  it('ignores push registration, so visitors don’t get each other’s pushes', async () => {
    const demo = await demoLogin();
    const res = await demo.post('/api/v1/me/devices', {
      token: 'ExponentPushToken[visitor]',
      platform: 'ios',
    });
    expect(res.status).toBe(204);
    expect(await PushDevice.countDocuments()).toBe(0);
  });

  it('never sends a password reset email for the demo account', async () => {
    await demoLogin();
    const res = await request(app).post('/api/v1/auth/forgot-password').send({ email: DEMO_EMAIL });
    expect(res.status).toBe(200);
    expect(sentEmails).toHaveLength(0);
  });
});

describe('nightly reset', () => {
  it('rebuilds the demo once the reset hour has passed, and only then', async () => {
    const first = await demoLogin();
    await Project.create({
      workspace: (await Workspace.findOne({ slug: 'northwind-studio-demo' }))._id,
      name: 'Left by a visitor',
      key: 'LEFT',
      statuses: [{ id: 'todo', name: 'To do', category: 'todo' }],
      createdBy: first.user.id,
    });

    // Just built: not due again today.
    expect(await runDemoReset(new Date())).toBe(false);

    // Tomorrow after the reset hour: rebuilt, the visitor's project is gone.
    const tomorrow = new Date(Date.now() + 26 * 60 * 60 * 1000);
    expect(await runDemoReset(tomorrow)).toBe(true);
    expect(await Project.countDocuments({ key: 'LEFT' })).toBe(0);
    const second = await demoLogin();
    expect(second.user.id).not.toBe(first.user.id);
  });
});
