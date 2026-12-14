// apps/api/tests/comments.test.js
// Comments, activity history and the in-app inbox against an in-memory MongoDB.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { Activity } from '../src/models/Activity.js';
import { Comment } from '../src/models/Comment.js';
import { Notification } from '../src/models/Notification.js';
import { sentEmails } from '../src/services/emailService.js';
import { sentPushes } from '../src/services/push/notify.js';
import { clearDb, startDb, stopDb } from './helpers/db.js';
import { WS, signUp, team } from './helpers/team.js';

const app = createApp();

beforeAll(startDb);
afterAll(stopDb);
beforeEach(async () => {
  await clearDb();
  sentEmails.length = 0;
  sentPushes.length = 0;
});

async function setup() {
  const t = await team(app, { Kari: 'member', Gus: 'guest' });
  const base = `${WS}/${t.id}`;
  const project = (await t.owner.post(`${base}/projects`, { name: 'Website' })).body.project;
  const task = (
    await t.owner.post(`${base}/projects/${project.id}/tasks`, {
      title: 'Hero',
      assignees: [t.kari.user.id],
    })
  ).body.task;
  return { ...t, base, project, task, taskUrl: `${base}/tasks/${task.id}` };
}

describe('comments', () => {
  it('adds, lists, edits and deletes comments', async () => {
    const { kari, owner, taskUrl, base } = await setup();
    const created = await kari.post(`${taskUrl}/comments`, { body: '  First draft is up  ' });
    expect(created.status).toBe(201);
    expect(created.body.comment).toMatchObject({
      body: 'First draft is up',
      author: { name: 'Kari' },
      editedAt: null,
    });

    const list = await owner.get(`${taskUrl}/comments`);
    expect(list.body.comments.map((c) => c.body)).toEqual(['First draft is up']);

    const id = created.body.comment.id;
    const edited = await kari.patch(`${base}/comments/${id}`, { body: 'Second draft is up' });
    expect(edited.body.comment.body).toBe('Second draft is up');
    expect(edited.body.comment.editedAt).toBeTypeOf('string');

    expect((await owner.patch(`${base}/comments/${id}`, { body: 'Hijack' })).status).toBe(403);
    expect((await kari.del(`${base}/comments/${id}`)).status).toBe(204);
    expect(await Comment.countDocuments()).toBe(0);
  });

  it('lets guests comment and admins delete anyone’s comment', async () => {
    const { gus, owner, taskUrl, base } = await setup();
    const res = await gus.post(`${taskUrl}/comments`, { body: 'Question from a guest' });
    expect(res.status).toBe(201);
    expect((await owner.del(`${base}/comments/${res.body.comment.id}`)).status).toBe(204);
  });

  it('rejects empty comments', async () => {
    const { kari, taskUrl } = await setup();
    const res = await kari.post(`${taskUrl}/comments`, { body: '   ' });
    expect(res.status).toBe(400);
  });

  it('shows the comment count on tasks', async () => {
    const { kari, owner, taskUrl, base, project } = await setup();
    await kari.post(`${taskUrl}/comments`, { body: 'One' });
    await owner.post(`${taskUrl}/comments`, { body: 'Two' });
    const tasks = (await owner.get(`${base}/projects/${project.id}/tasks`)).body.tasks;
    expect(tasks[0].commentCount).toBe(2);
  });

  it('notifies everyone involved except the author', async () => {
    const { kari, owner, gus, taskUrl } = await setup();
    await Notification.deleteMany({});

    // Owner created the task, Kari is assigned: Owner comments → Kari is told.
    await owner.post(`${taskUrl}/comments`, { body: 'Can you take a look?' });
    let inbox = await Notification.find({}).sort({ createdAt: 1 });
    expect(inbox.map((n) => String(n.user))).toEqual([kari.user.id]);
    expect(inbox[0]).toMatchObject({
      type: 'comments',
      title: 'Owner commented on WEB-1',
      body: 'Can you take a look?',
    });

    // Gus joins the conversation → owner (creator + commenter) and Kari are told, not Gus.
    await Notification.deleteMany({});
    await gus.post(`${taskUrl}/comments`, { body: 'Me too' });
    inbox = await Notification.find({});
    expect(inbox.map((n) => String(n.user)).sort()).toEqual([kari.user.id, owner.user.id].sort());
  });
});

describe('mentions', () => {
  const token = (person) => `<@${person.user.id}>`;

  it('stores mentions of members, ignores strangers and returns names', async () => {
    const { owner, kari, taskUrl } = await setup();
    const stranger = await signUp(app, 'Stranger');
    const res = await owner.post(`${taskUrl}/comments`, {
      body: `Ping ${token(kari)} and ${token(stranger)}`,
    });
    expect(res.status).toBe(201);
    expect(res.body.comment.mentions).toEqual([{ id: kari.user.id, name: 'Kari' }]);
    expect(res.body.comment.body).toBe(`Ping ${token(kari)} and ${token(stranger)}`);

    const list = await owner.get(`${taskUrl}/comments`);
    expect(list.body.comments[0].mentions).toEqual([{ id: kari.user.id, name: 'Kari' }]);
  });

  it('tells mentioned people once, with names in the preview', async () => {
    const { owner, kari, gus, taskUrl } = await setup();
    await Notification.deleteMany({});

    // Kari is assigned (would normally get "commented on"); Gus isn't involved at all.
    await owner.post(`${taskUrl}/comments`, { body: `${token(kari)} ${token(gus)} have a look` });
    const inbox = await Notification.find({}).sort({ user: 1 });
    expect(inbox).toHaveLength(2);
    for (const n of inbox) {
      expect(n).toMatchObject({
        type: 'mentions',
        title: 'Owner mentioned you on WEB-1',
        body: '@Kari @Gus have a look',
      });
    }
    expect(inbox.map((n) => String(n.user)).sort()).toEqual([kari.user.id, gus.user.id].sort());
  });

  it('does not notify the author for mentioning themselves', async () => {
    const { owner, taskUrl } = await setup();
    await Notification.deleteMany({});
    await owner.post(`${taskUrl}/comments`, { body: `Note to self ${token(owner)}` });
    const mine = await Notification.find({ user: owner.user.id });
    expect(mine).toHaveLength(0);
  });

  it('only notifies people added when a comment is edited', async () => {
    const { owner, kari, gus, base, taskUrl } = await setup();
    const created = await owner.post(`${taskUrl}/comments`, { body: `Hi ${token(kari)}` });
    await Notification.deleteMany({});

    const edited = await owner.patch(`${base}/comments/${created.body.comment.id}`, {
      body: `Hi ${token(kari)} and ${token(gus)}`,
    });
    expect(edited.status).toBe(200);
    expect(edited.body.comment.mentions.map((m) => m.id)).toEqual([kari.user.id, gus.user.id]);
    const inbox = await Notification.find({});
    expect(inbox.map((n) => String(n.user))).toEqual([gus.user.id]);
    expect(inbox[0].type).toBe('mentions');
  });

  it('can be turned off for push, but still lands in the inbox', async () => {
    const { owner, kari, taskUrl } = await setup();
    await kari.patch('/api/v1/me/notification-settings', { mentions: false });
    await kari.post('/api/v1/me/devices', { token: 'ExponentPushToken[kari]', platform: 'ios' });
    await Notification.deleteMany({});
    sentPushes.length = 0;

    await owner.post(`${taskUrl}/comments`, { body: `${token(kari)} quick one` });
    expect(await Notification.countDocuments({ user: kari.user.id, type: 'mentions' })).toBe(1);
    expect(sentPushes.filter((p) => p.userId === kari.user.id)).toHaveLength(0);
  });
});

describe('activity', () => {
  it('records creation and every change with readable names', async () => {
    const { owner, kari, taskUrl } = await setup();
    await owner.patch(taskUrl, {
      title: 'Hero v2',
      priority: 'high',
      dueDate: '2026-12-24',
      assignees: [owner.user.id],
    });
    await owner.post(`${taskUrl}/move`, { status: 'done' });

    const res = await kari.get(`${taskUrl}/activity`);
    expect(res.status).toBe(200);
    const items = res.body.activity.map((a) => [a.type, a.data]);
    expect(items).toEqual([
      ['created', {}],
      ['title', { from: 'Hero', to: 'Hero v2' }],
      ['priority', { from: 'none', to: 'high' }],
      ['due', { from: null, to: '2026-12-24' }],
      [
        'assignees',
        {
          added: [{ id: owner.user.id, name: 'Owner' }],
          removed: [{ id: kari.user.id, name: 'Kari' }],
        },
      ],
      ['status', { from: 'Backlog', to: 'Done' }],
    ]);
    expect(res.body.activity[0].actor).toMatchObject({ name: 'Owner' });
  });

  it('records nothing when nothing changed', async () => {
    const { owner, taskUrl } = await setup();
    await owner.patch(taskUrl, { title: 'Hero' });
    await owner.post(`${taskUrl}/move`, { status: 'backlog' });
    expect(await Activity.countDocuments({ type: { $ne: 'created' } })).toBe(0);
  });

  it('is deleted with the task', async () => {
    const { owner, taskUrl } = await setup();
    await owner.post(`${taskUrl}/comments`, { body: 'Bye' });
    await owner.del(taskUrl);
    expect(await Activity.countDocuments()).toBe(0);
    expect(await Comment.countDocuments()).toBe(0);
  });
});

describe('inbox', () => {
  it('lists notifications with the unread count and marks them read', async () => {
    const { kari, owner, taskUrl, id } = await setup();
    // Setup assigned Kari (1). A comment and a move add two more.
    await owner.post(`${taskUrl}/comments`, { body: 'Ping' });
    await owner.post(`${taskUrl}/move`, { status: 'done' });

    const res = await kari.get(`/api/v1/me/notifications?workspaceId=${id}`);
    expect(res.body.unreadCount).toBe(3);
    expect(res.body.notifications.map((n) => n.type)).toEqual([
      'statusChanged',
      'comments',
      'assigned',
    ]);
    expect(res.body.notifications[0]).toMatchObject({
      title: 'WEB-1 → Done',
      actor: { name: 'Owner' },
      data: { type: 'task', workspaceId: id },
      readAt: null,
    });

    const one = res.body.notifications[2].id;
    await kari.post('/api/v1/me/notifications/read', { ids: [one] });
    expect((await kari.get(`/api/v1/me/notifications?workspaceId=${id}`)).body.unreadCount).toBe(2);
    expect(
      (await kari.get(`/api/v1/me/notifications?unread=true`)).body.notifications,
    ).toHaveLength(2);

    await kari.post('/api/v1/me/notifications/read', { all: true, workspaceId: id });
    expect((await kari.get(`/api/v1/me/notifications`)).body.unreadCount).toBe(0);
  });

  it('only shows your own notifications', async () => {
    const { owner, id } = await setup();
    const res = await owner.get(`/api/v1/me/notifications?workspaceId=${id}`);
    expect(res.body.notifications).toHaveLength(0);
  });

  it('adds to the inbox even when push is turned off for that kind', async () => {
    const { kari, owner, taskUrl } = await setup();
    await kari.patch('/api/v1/me/notification-settings', { comments: false });
    await Notification.deleteMany({});
    await owner.post(`${taskUrl}/comments`, { body: 'Quiet ping' });
    expect(await Notification.countDocuments({ user: kari.user.id })).toBe(1);
    expect(sentPushes.filter((p) => p.title.includes('commented'))).toHaveLength(0);
  });
});
