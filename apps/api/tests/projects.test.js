// apps/api/tests/projects.test.js
// Projects, statuses, tasks, ordering and subtasks against an in-memory MongoDB.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { Project } from '../src/models/Project.js';
import { Task } from '../src/models/Task.js';
import { sentEmails } from '../src/services/emailService.js';
import { clearDb, startDb, stopDb } from './helpers/db.js';
import { WS, signUp, team } from './helpers/team.js';

const app = createApp();

beforeAll(startDb);
afterAll(stopDb);
beforeEach(async () => {
  await clearDb();
  sentEmails.length = 0;
});

/** Workspace with owner + member + guest and one project "Qup Website" (key QW). */
async function setup() {
  const t = await team(app, { Kari: 'member', Gus: 'guest' });
  const base = `${WS}/${t.id}`;
  const created = await t.owner.post(`${base}/projects`, { name: 'Qup Website' });
  expect(created.status).toBe(201);
  const project = created.body.project;
  const tasksUrl = `${base}/projects/${project.id}/tasks`;

  const addTask = async (body, who = t.owner) => {
    const res = await who.post(tasksUrl, typeof body === 'string' ? { title: body } : body);
    expect(res.status).toBe(201);
    return res.body.task;
  };
  const listTasks = async (query = '', who = t.owner) =>
    (await who.get(`${tasksUrl}${query}`)).body.tasks;

  return { ...t, base, project, tasksUrl, addTask, listTasks };
}

describe('projects', () => {
  it('creates a project with a key, default columns and a colour', async () => {
    const { project } = await setup();
    expect(project).toMatchObject({ name: 'Qup Website', key: 'QW', archived: false });
    expect(project.statuses.map((s) => s.id)).toEqual([
      'backlog',
      'todo',
      'in_progress',
      'in_review',
      'done',
    ]);
    expect(project.color).toMatch(/^#[0-9a-f]{6}$/i);
    expect(project.taskCount).toEqual({ total: 0, done: 0 });
    expect(project.taskCounter).toBeUndefined();
  });

  it('keeps keys unique per workspace', async () => {
    const { owner, base } = await setup();
    const auto = await owner.post(`${base}/projects`, { name: 'Quick Wins' });
    expect(auto.body.project.key).toBe('QW2');

    const taken = await owner.post(`${base}/projects`, { name: 'Other', key: 'qw' });
    expect(taken.status).toBe(409);
    expect(taken.body.error.code).toBe('KEY_TAKEN');

    const custom = await owner.post(`${base}/projects`, { name: 'Other', key: 'ops' });
    expect(custom.body.project.key).toBe('OPS');
  });

  it('lists projects with task counts', async () => {
    const { owner, base, addTask, project } = await setup();
    await addTask('One');
    await addTask({ title: 'Two', status: 'done' });
    const res = await owner.get(`${base}/projects`);
    expect(res.body.projects).toHaveLength(1);
    expect(res.body.projects[0].taskCount).toEqual({ total: 2, done: 1 });

    const one = await owner.get(`${base}/projects/${project.id}`);
    expect(one.body.project.statusCounts).toEqual({ backlog: 1, done: 1 });
  });

  it('lets guests read, members create, and only admins delete', async () => {
    const { kari, gus, base, project } = await setup();
    expect((await gus.get(`${base}/projects`)).status).toBe(200);
    expect((await gus.post(`${base}/projects`, { name: 'Nope' })).status).toBe(403);
    expect((await kari.post(`${base}/projects`, { name: 'Kari project' })).status).toBe(201);
    expect((await kari.del(`${base}/projects/${project.id}`)).status).toBe(403);
  });

  it('archives and unarchives', async () => {
    const { owner, base, project, tasksUrl } = await setup();
    const archived = await owner.patch(`${base}/projects/${project.id}`, { archived: true });
    expect(archived.body.project.archived).toBe(true);

    expect((await owner.get(`${base}/projects`)).body.projects).toHaveLength(0);
    expect((await owner.get(`${base}/projects?archived=true`)).body.projects).toHaveLength(1);

    const task = await owner.post(tasksUrl, { title: 'Too late' });
    expect(task.status).toBe(400);
    expect(task.body.error.code).toBe('PROJECT_ARCHIVED');

    await owner.patch(`${base}/projects/${project.id}`, { archived: false });
    expect((await owner.get(`${base}/projects`)).body.projects).toHaveLength(1);
  });

  it('deletes a project with its tasks', async () => {
    const { owner, base, project, addTask } = await setup();
    await addTask('One');
    expect((await owner.del(`${base}/projects/${project.id}`)).status).toBe(204);
    expect(await Task.countDocuments({ project: project.id })).toBe(0);
    expect((await owner.get(`${base}/projects/${project.id}`)).status).toBe(404);
  });
});

describe('statuses', () => {
  it('adds, renames and reorders columns', async () => {
    const { owner, base, project } = await setup();
    const res = await owner.put(`${base}/projects/${project.id}/statuses`, {
      statuses: [
        { id: 'todo', name: 'Open', category: 'todo' },
        { name: 'QA', category: 'in_progress', color: '#0ea5e9' },
        { id: 'done', name: 'Shipped', category: 'done' },
      ],
    });
    expect(res.status).toBe(200);
    expect(res.body.project.statuses).toEqual([
      { id: 'todo', name: 'Open', category: 'todo', color: '#64748b' },
      { id: 'qa', name: 'QA', category: 'in_progress', color: '#0ea5e9' },
      { id: 'done', name: 'Shipped', category: 'done', color: '#22c55e' },
    ]);
  });

  it('refuses to remove a column that has tasks', async () => {
    const { owner, base, project, addTask } = await setup();
    await addTask({ title: 'In progress', status: 'in_progress' });
    const res = await owner.put(`${base}/projects/${project.id}/statuses`, {
      statuses: [
        { id: 'todo', name: 'To do', category: 'todo' },
        { id: 'done', name: 'Done', category: 'done' },
      ],
    });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('STATUS_IN_USE');
    expect(res.body.error.details).toEqual({ in_progress: 1 });
  });

  it('is admin-only', async () => {
    const { kari, base, project } = await setup();
    const res = await kari.put(`${base}/projects/${project.id}/statuses`, {
      statuses: [{ name: 'Done', category: 'done' }],
    });
    expect(res.status).toBe(403);
  });
});

describe('tasks', () => {
  it('numbers tasks per project and puts them in the first todo column', async () => {
    const { addTask } = await setup();
    const a = await addTask('First');
    const b = await addTask('Second');
    expect(a).toMatchObject({ key: 'QW-1', number: 1, status: 'backlog', priority: 'none' });
    expect(b.key).toBe('QW-2');
    expect(a.subtaskCount).toEqual({ total: 0, done: 0 });
  });

  it('assigns workspace members and rejects strangers', async () => {
    const { addTask, kari, tasksUrl, owner } = await setup();
    const task = await addTask({ title: 'Design', assignees: [kari.user.id] });
    expect(task.assignees).toEqual([
      expect.objectContaining({ id: kari.user.id, name: 'Kari', email: 'kari@example.com' }),
    ]);
    expect(task.assignees[0].passwordHash).toBeUndefined();

    const stranger = await signUp(app, 'Stranger');
    const res = await owner.post(tasksUrl, { title: 'X', assignees: [stranger.user.id] });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_ASSIGNEE');
  });

  it('rejects unknown statuses', async () => {
    const { owner, tasksUrl } = await setup();
    const res = await owner.post(tasksUrl, { title: 'X', status: 'nope' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_STATUS');
  });

  it('sets completedAt from the status category', async () => {
    const { owner, base, addTask } = await setup();
    const done = await addTask({ title: 'Done already', status: 'done' });
    expect(done.completedAt).toBeTypeOf('string');

    const reopened = await owner.patch(`${base}/tasks/${done.id}`, { status: 'todo' });
    expect(reopened.body.task.completedAt).toBeNull();

    const closed = await owner.patch(`${base}/tasks/${done.id}`, { status: 'done' });
    expect(closed.body.task.completedAt).toBeTypeOf('string');
  });

  it('updates fields and clears the due date with null', async () => {
    const { owner, base, addTask } = await setup();
    const task = await addTask({ title: 'Old', dueDate: '2026-12-24', labels: ['ui'] });
    expect(task.dueDate).toBe('2026-12-24T00:00:00.000Z');

    const res = await owner.patch(`${base}/tasks/${task.id}`, {
      title: 'New',
      priority: 'high',
      labels: ['ui', 'bug'],
      dueDate: null,
    });
    expect(res.body.task).toMatchObject({
      title: 'New',
      priority: 'high',
      labels: ['ui', 'bug'],
      dueDate: null,
    });
  });

  it('filters by status, assignee, priority, label and text', async () => {
    const { addTask, listTasks, kari } = await setup();
    await addTask({ title: 'Fix login bug', priority: 'urgent', labels: ['bug'] });
    await addTask({ title: 'Write docs', status: 'todo', assignees: [kari.user.id] });
    await addTask({ title: 'Ship', status: 'done' });

    expect((await listTasks('?status=todo')).map((t) => t.title)).toEqual(['Write docs']);
    expect((await listTasks('?priority=urgent')).map((t) => t.title)).toEqual(['Fix login bug']);
    expect((await listTasks('?label=bug')).map((t) => t.title)).toEqual(['Fix login bug']);
    expect((await listTasks('?q=LOGIN')).map((t) => t.title)).toEqual(['Fix login bug']);
    expect((await listTasks('?q=QW-2')).map((t) => t.title)).toEqual(['Write docs']);
    expect((await listTasks('?assignee=me', kari)).map((t) => t.title)).toEqual(['Write docs']);
    expect((await listTasks('?assignee=me')).map((t) => t.title)).toEqual([]);
  });

  it('rejects bad query parameters', async () => {
    const { owner, tasksUrl } = await setup();
    const res = await owner.get(`${tasksUrl}?priority=extreme`);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('lets guests read but not write', async () => {
    const { gus, base, tasksUrl, addTask } = await setup();
    const task = await addTask('Read me');
    expect((await gus.get(`${base}/tasks/${task.id}`)).status).toBe(200);
    expect((await gus.post(tasksUrl, { title: 'X' })).status).toBe(403);
    expect((await gus.patch(`${base}/tasks/${task.id}`, { title: 'X' })).status).toBe(403);
  });

  it('is invisible from other workspaces', async () => {
    const { addTask } = await setup();
    const task = await addTask('Secret');
    const other = await signUp(app, 'Other');
    const ws = (await other.get(WS)).body.workspaces[0];
    const res = await other.get(`${WS}/${ws.id}/tasks/${task.id}`);
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('TASK_NOT_FOUND');
  });
});

describe('drag and drop', () => {
  async function column() {
    const s = await setup();
    const a = await s.addTask({ title: 'A', status: 'todo' });
    const b = await s.addTask({ title: 'B', status: 'todo' });
    const c = await s.addTask({ title: 'C', status: 'todo' });
    const titles = async (status = 'todo') =>
      (await s.listTasks(`?status=${status}`)).map((t) => t.title);
    const move = (task, body) => s.owner.post(`${s.base}/tasks/${task.id}/move`, body);
    return { ...s, a, b, c, titles, move };
  }

  it('moves a task between two others', async () => {
    const { a, b, c, titles, move } = await column();
    const res = await move(c, { status: 'todo', afterId: a.id, beforeId: b.id });
    expect(res.status).toBe(200);
    expect(await titles()).toEqual(['A', 'C', 'B']);
  });

  it('moves to the top and the bottom', async () => {
    const { a, c, titles, move } = await column();
    await move(c, { status: 'todo', beforeId: a.id });
    expect(await titles()).toEqual(['C', 'A', 'B']);
    await move(c, { status: 'todo', afterId: (await Task.findOne({ title: 'B' })).id });
    expect(await titles()).toEqual(['A', 'B', 'C']);
  });

  it('moves to another column, at the end or at a position', async () => {
    const { a, b, c, titles, move } = await column();
    const done = await move(a, { status: 'done' });
    expect(done.body.task).toMatchObject({ status: 'done' });
    expect(done.body.task.completedAt).toBeTypeOf('string');

    await move(b, { status: 'done', beforeId: a.id });
    expect(await titles('done')).toEqual(['B', 'A']);
    expect(await titles('todo')).toEqual(['C']);
    expect(c.status).toBe('todo');
  });

  it('rebalances when there is no room left between two tasks', async () => {
    const { a, b, c, titles, move } = await column();
    await Task.updateOne({ _id: a.id }, { order: 1 });
    await Task.updateOne({ _id: b.id }, { order: 1 + 1e-9 });
    const res = await move(c, { status: 'todo', afterId: a.id, beforeId: b.id });
    expect(res.status).toBe(200);
    expect(await titles()).toEqual(['A', 'C', 'B']);
    const orders = (await Task.find({ status: 'todo' }).sort({ order: 1 })).map((t) => t.order);
    expect(new Set(orders).size).toBe(3);
  });

  it('rejects neighbours from another column or in the wrong order', async () => {
    const { a, b, c, move, addTask } = await column();
    const other = await addTask({ title: 'Elsewhere', status: 'done' });
    const wrongColumn = await move(c, { status: 'todo', afterId: other.id });
    expect(wrongColumn.status).toBe(400);
    expect(wrongColumn.body.error.code).toBe('INVALID_POSITION');

    const reversed = await move(c, { status: 'todo', afterId: b.id, beforeId: a.id });
    expect(reversed.status).toBe(400);

    const self = await move(c, { status: 'todo', afterId: c.id });
    expect(self.status).toBe(400);
  });
});

describe('subtasks', () => {
  it('nests one level, counts progress and deletes with the parent', async () => {
    const { owner, base, addTask, listTasks, tasksUrl } = await setup();
    const parent = await addTask('Launch');
    const s1 = await addTask({ title: 'Copy', parentId: parent.id });
    await addTask({ title: 'Images', parentId: parent.id, status: 'done' });
    expect(s1.key).toBe('QW-2');

    expect((await listTasks()).map((t) => t.title)).toEqual(['Launch']);
    expect((await listTasks()).at(0).subtaskCount).toEqual({ total: 2, done: 1 });
    expect((await listTasks(`?parentId=${parent.id}`)).map((t) => t.title)).toEqual([
      'Copy',
      'Images',
    ]);

    const detail = await owner.get(`${base}/tasks/${parent.id}`);
    expect(detail.body.task.subtasks.map((s) => s.title)).toEqual(['Copy', 'Images']);
    expect(detail.body.task.project).toMatchObject({ key: 'QW', name: 'Qup Website' });

    const deeper = await owner.post(tasksUrl, { title: 'Too deep', parentId: s1.id });
    expect(deeper.status).toBe(400);
    expect(deeper.body.error.code).toBe('INVALID_PARENT');

    expect((await owner.del(`${base}/tasks/${parent.id}`)).status).toBe(204);
    expect(await Task.countDocuments({})).toBe(0);
  });
});

describe('my tasks', () => {
  it('lists open tasks assigned to me across projects, soonest due first', async () => {
    const { owner, base, addTask, kari } = await setup();
    const other = await owner.post(`${base}/projects`, { name: 'Ops' });
    const opsTasks = `${base}/projects/${other.body.project.id}/tasks`;

    await addTask({ title: 'Later', assignees: [kari.user.id], dueDate: '2027-01-10' });
    await addTask({ title: 'No date', assignees: [kari.user.id] });
    await addTask({ title: 'Finished', assignees: [kari.user.id], status: 'done' });
    await addTask({ title: 'Not mine' });
    await owner.post(opsTasks, { title: 'Soon', assignees: [kari.user.id], dueDate: '2026-12-20' });

    const res = await kari.get(`${base}/my-tasks`);
    expect(res.status).toBe(200);
    expect(res.body.tasks.map((t) => t.title)).toEqual(['Soon', 'Later', 'No date']);
    expect(res.body.tasks[0].project).toMatchObject({ key: 'OPS', name: 'Ops' });
  });
});

describe('cleanup', () => {
  it('deleting a workspace deletes its projects and tasks', async () => {
    const { owner, id, addTask } = await setup();
    await addTask('One');
    await owner.del(`${WS}/${id}`);
    expect(await Project.countDocuments({ workspace: id })).toBe(0);
    expect(await Task.countDocuments({ workspace: id })).toBe(0);
  });
});
