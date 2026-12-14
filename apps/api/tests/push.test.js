// apps/api/tests/push.test.js
// Devices, settings and push triggers against an in-memory MongoDB.
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { runDueReminders } from '../src/jobs/dueReminders.js';
import { PushDevice } from '../src/models/PushDevice.js';
import { sentEmails } from '../src/services/emailService.js';
import { sentPushes } from '../src/services/push/notify.js';
import { clearDb, startDb, stopDb } from './helpers/db.js';
import { WS, team } from './helpers/team.js';

const app = createApp();
const token = (name) => `ExponentPushToken[${name}]`;

beforeAll(startDb);
afterAll(stopDb);
beforeEach(async () => {
  await clearDb();
  sentEmails.length = 0;
  sentPushes.length = 0;
});

/** Owner + Kari (member), both with a registered phone, and one project. */
async function setup() {
  const t = await team(app, { Kari: 'member' });
  expect(
    (await t.owner.post('/api/v1/me/devices', { token: token('owner'), platform: 'ios' })).status,
  ).toBe(204);
  expect(
    (await t.kari.post('/api/v1/me/devices', { token: token('kari'), platform: 'android' })).status,
  ).toBe(204);
  const project = (await t.owner.post(`${WS}/${t.id}/projects`, { name: 'Website' })).body.project;
  const tasksUrl = `${WS}/${t.id}/projects/${project.id}/tasks`;
  return { ...t, project, tasksUrl };
}

describe('devices', () => {
  it('registers, re-registers and unregisters tokens', async () => {
    const { owner, kari } = await setup();
    expect(await PushDevice.countDocuments()).toBe(2);

    // Same phone, now logged in as Kari: the token moves to her.
    await kari.post('/api/v1/me/devices', { token: token('owner') });
    expect(await PushDevice.countDocuments({ user: kari.user.id })).toBe(2);

    // Owner can't remove Kari's token…
    await request(app)
      .delete('/api/v1/me/devices')
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ token: token('kari') });
    expect(await PushDevice.countDocuments()).toBe(2);
    // …but Kari can.
    await request(app)
      .delete('/api/v1/me/devices')
      .set('Authorization', `Bearer ${kari.token}`)
      .send({ token: token('kari') });
    expect(await PushDevice.countDocuments()).toBe(1);
  });

  it('rejects tokens that are not Expo push tokens', async () => {
    const { owner } = await setup();
    const res = await owner.post('/api/v1/me/devices', { token: 'abc' });
    expect(res.status).toBe(400);
  });
});

describe('settings', () => {
  it('defaults to everything on and saves changes', async () => {
    const { kari } = await setup();
    expect((await kari.get('/api/v1/me/notification-settings')).body.settings).toEqual({
      assigned: true,
      statusChanged: true,
      dueToday: true,
      comments: true,
      mentions: true,
    });
    const res = await kari.patch('/api/v1/me/notification-settings', { statusChanged: false });
    expect(res.body.settings).toEqual({
      assigned: true,
      statusChanged: false,
      dueToday: true,
      comments: true,
      mentions: true,
    });
  });
});

describe('triggers', () => {
  it('pushes to a newly assigned person, not to the one who assigned', async () => {
    const { owner, kari, tasksUrl, id } = await setup();
    await owner.post(tasksUrl, { title: 'Hero', assignees: [kari.user.id, owner.user.id] });

    expect(sentPushes).toHaveLength(1);
    expect(sentPushes[0]).toMatchObject({
      to: token('kari'),
      title: 'Assigned to you',
      body: 'Owner assigned you WEB-1: Hero',
      data: { type: 'task', workspaceId: id },
    });
    expect(sentPushes[0].data.taskId).toBeTypeOf('string');
  });

  it('only pushes for assignees added in an update', async () => {
    const { owner, kari, tasksUrl, id } = await setup();
    const task = (await owner.post(tasksUrl, { title: 'Hero' })).body.task;
    sentPushes.length = 0;

    await owner.patch(`${WS}/${id}/tasks/${task.id}`, { assignees: [kari.user.id] });
    expect(sentPushes.map((p) => p.to)).toEqual([token('kari')]);

    sentPushes.length = 0;
    await owner.patch(`${WS}/${id}/tasks/${task.id}`, {
      assignees: [kari.user.id],
      title: 'Hero v2',
    });
    expect(sentPushes).toHaveLength(0);
  });

  it('pushes status changes to assignees, from move and from update', async () => {
    const { owner, kari, tasksUrl, id } = await setup();
    const task = (await owner.post(tasksUrl, { title: 'Hero', assignees: [kari.user.id] })).body
      .task;
    sentPushes.length = 0;

    await owner.post(`${WS}/${id}/tasks/${task.id}/move`, { status: 'in_progress' });
    expect(sentPushes).toHaveLength(1);
    expect(sentPushes[0]).toMatchObject({
      to: token('kari'),
      title: 'WEB-1 → In progress',
      body: 'Owner moved “Hero”',
    });

    sentPushes.length = 0;
    await owner.patch(`${WS}/${id}/tasks/${task.id}`, { status: 'done' });
    expect(sentPushes.map((p) => p.title)).toEqual(['WEB-1 → Done']);

    sentPushes.length = 0;
    await owner.post(`${WS}/${id}/tasks/${task.id}/move`, { status: 'done' }); // same column
    expect(sentPushes).toHaveLength(0);
  });

  it('does not push your own changes back to you', async () => {
    const { kari, tasksUrl, id } = await setup();
    const task = (await kari.post(tasksUrl, { title: 'Mine', assignees: [kari.user.id] })).body
      .task;
    await kari.post(`${WS}/${id}/tasks/${task.id}/move`, { status: 'done' });
    expect(sentPushes).toHaveLength(0);
  });

  it('respects settings', async () => {
    const { owner, kari, tasksUrl } = await setup();
    await kari.patch('/api/v1/me/notification-settings', { assigned: false });
    await owner.post(tasksUrl, { title: 'Quiet', assignees: [kari.user.id] });
    expect(sentPushes).toHaveLength(0);
  });
});

describe('due today reminders', () => {
  const today = () => new Date().toISOString().slice(0, 10);
  const lateToday = () => {
    const d = new Date();
    d.setUTCHours(23, 0, 0, 0);
    return d;
  };

  it('sends once per day, one push per person, and again after the date changes', async () => {
    const { owner, kari, tasksUrl, id } = await setup();
    const t1 = (
      await owner.post(tasksUrl, { title: 'Ship', dueDate: today(), assignees: [kari.user.id] })
    ).body.task;
    await owner.post(tasksUrl, { title: 'Docs', dueDate: today(), assignees: [kari.user.id] });
    await owner.post(tasksUrl, {
      title: 'Done already',
      dueDate: today(),
      assignees: [kari.user.id],
      status: 'done',
    });
    await owner.post(tasksUrl, { title: 'Nobody', dueDate: today() });
    sentPushes.length = 0;

    expect(await runDueReminders(lateToday())).toBe(2);
    expect(sentPushes).toHaveLength(1);
    expect(sentPushes[0]).toMatchObject({
      to: token('kari'),
      title: '2 tasks due today',
      data: { type: 'today', workspaceId: id },
    });

    sentPushes.length = 0;
    expect(await runDueReminders(lateToday())).toBe(0);
    expect(sentPushes).toHaveLength(0);

    // Moving the due date (to today again) resets the reminder for that task.
    await owner.patch(`${WS}/${id}/tasks/${t1.id}`, { dueDate: today() });
    sentPushes.length = 0;
    expect(await runDueReminders(lateToday())).toBe(1);
    expect(sentPushes[0]).toMatchObject({ title: 'Due today', body: 'WEB-1: Ship' });
  });

  it('waits until the reminder hour', async () => {
    const { owner, kari, tasksUrl } = await setup();
    await owner.post(tasksUrl, { title: 'Ship', dueDate: today(), assignees: [kari.user.id] });
    const early = new Date();
    early.setUTCHours(1, 0, 0, 0);
    expect(await runDueReminders(early)).toBe(0);
  });
});
