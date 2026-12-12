// apps/api/tests/realtime-api.test.js
// End to end: HTTP changes reach other clients over Socket.IO (in-memory MongoDB).
import { createServer } from 'node:http';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { closeRealtime, initRealtime } from '../src/realtime/socket.js';
import { sentEmails } from '../src/services/emailService.js';
import { clearDb, startDb, stopDb } from './helpers/db.js';
import { ask, client, next, silent } from './helpers/sockets.js';
import { WS, signUp, team } from './helpers/team.js';

const app = createApp();
let server;
let url;
const open = [];

beforeAll(async () => {
  await startDb();
  server = createServer(app);
  initRealtime(server);
  await new Promise((resolve) => server.listen(0, resolve));
  url = `http://localhost:${server.address().port}`;
});

afterAll(async () => {
  await closeRealtime();
  await new Promise((resolve) => server.close(resolve));
  await stopDb();
});

beforeEach(async () => {
  await clearDb();
  sentEmails.length = 0;
});

afterEach(() => open.splice(0).forEach((s) => s.close()));

async function connect(person) {
  const socket = await client(url, person.token);
  open.push(socket);
  return socket;
}

/** Owner + Kari in a workspace with one project; both connected and viewing it. */
async function setup() {
  const t = await team(app, { Kari: 'member' });
  const project = (await t.owner.post(`${WS}/${t.id}/projects`, { name: 'Website' })).body.project;
  const ownerSocket = await connect(t.owner);
  const kariSocket = await connect(t.kari);
  for (const s of [ownerSocket, kariSocket]) {
    expect(await ask(s, 'workspace:join', { workspaceId: t.id })).toEqual({ ok: true });
    expect((await ask(s, 'project:join', { projectId: project.id })).ok).toBe(true);
  }
  const tasksUrl = `${WS}/${t.id}/projects/${project.id}/tasks`;
  /** POST as the owner from their socket, like the web app does. */
  const ownerPost = (url2, body) =>
    request(app)
      .post(url2)
      .set('Authorization', `Bearer ${t.owner.token}`)
      .set('X-Socket-Id', ownerSocket.id)
      .send(body);
  return { ...t, project, ownerSocket, kariSocket, tasksUrl, ownerPost };
}

describe('real-time over the API', () => {
  it('rejects sockets with a bad token and non-members', async () => {
    await expect(client(url, 'nope')).rejects.toThrow('unauthorized');
    const { id, project } = await setup();
    const stranger = await connect(await signUp(app, 'Stranger'));
    expect(await ask(stranger, 'workspace:join', { workspaceId: id })).toMatchObject({ ok: false });
    expect(await ask(stranger, 'project:join', { projectId: project.id })).toMatchObject({
      ok: false,
    });
  });

  it('shows who is viewing a project', async () => {
    const { project, ownerSocket, kari } = await setup();
    const res = await ask(ownerSocket, 'project:join', { projectId: project.id });
    expect(res.users.map((u) => u.name).sort()).toEqual(['Kari', 'Owner']);
    expect(res.users.find((u) => u.name === 'Kari').id).toBe(kari.user.id);
  });

  it('sends new and moved tasks to others, not back to the sender', async () => {
    const { kariSocket, ownerSocket, tasksUrl, ownerPost, id, project } = await setup();

    const kariCreated = next(kariSocket, 'task:created');
    const kariChanged = next(kariSocket, 'tasks:changed');
    const ownerSilent = silent(ownerSocket, 'task:created');
    const created = await ownerPost(tasksUrl, { title: 'Live!' });
    expect(created.status).toBe(201);
    expect((await kariCreated).task).toMatchObject({ title: 'Live!', key: 'WEB-1' });
    expect(await kariChanged).toEqual({ projectId: project.id });
    expect(await ownerSilent).toBe(true);

    const kariMoved = next(kariSocket, 'task:updated');
    await ownerPost(`${WS}/${id}/tasks/${created.body.task.id}/move`, { status: 'done' });
    expect((await kariMoved).task).toMatchObject({ status: 'done' });
  });

  it('sends deletes and project changes', async () => {
    const { kariSocket, owner, tasksUrl, ownerPost, id, project } = await setup();
    const task = (await ownerPost(tasksUrl, { title: 'Temp' })).body.task;

    const kariDeleted = next(kariSocket, 'task:deleted');
    await owner.del(`${WS}/${id}/tasks/${task.id}`);
    expect(await kariDeleted).toEqual({ id: task.id, parent: null });

    const kariProject = next(kariSocket, 'project:updated');
    await owner.patch(`${WS}/${id}/projects/${project.id}`, { name: 'Website 2' });
    expect((await kariProject).project.name).toBe('Website 2');
  });

  it('removing a member disconnects them from the workspace rooms', async () => {
    const { kariSocket, owner, kari, id, tasksUrl, ownerPost } = await setup();
    const removed = next(kariSocket, 'workspace:removed');
    await owner.del(`${WS}/${id}/members/${kari.user.id}`);
    expect(await removed).toEqual({ workspaceId: id });

    const kariSilent = silent(kariSocket, 'task:created');
    await ownerPost(tasksUrl, { title: 'Private now' });
    expect(await kariSilent).toBe(true);
  });
});
