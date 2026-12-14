// apps/api/tests/search.test.js
// GET /workspaces/:id/search against an in-memory MongoDB.
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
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

/** Owner + Kari (member) + Gus (guest), project "Qup Website" (key QW) with a few tasks. */
async function setup() {
  const t = await team(app, { Kari: 'member', Gus: 'guest' });
  const base = `${WS}/${t.id}`;
  const project = (await t.owner.post(`${base}/projects`, { name: 'Qup Website' })).body.project;
  const add = async (body) => {
    const res = await t.owner.post(`${base}/projects/${project.id}/tasks`, body);
    expect(res.status).toBe(201);
    return res.body.task;
  };
  const pricing = await add({ title: 'Write the pricing page' }); // QW-1
  const footer = await add({ title: 'Footer links', description: 'Link to pricing and terms' }); // QW-2
  const done = await add({ title: 'Pricing research', status: 'done' }); // QW-3
  const search = (q, who = t.owner, extra = '') =>
    who.get(`${base}/search?q=${encodeURIComponent(q)}${extra}`);
  return { ...t, base, project, pricing, footer, done, search };
}

describe('workspace search', () => {
  it('finds tasks by title and description, best title match first', async () => {
    const { search, pricing, footer, done } = await setup();
    const res = await search('pricing');
    expect(res.status).toBe(200);
    expect(res.body.query).toBe('pricing');
    // "Pricing research" starts with the word, so it beats "Write the pricing page" even though
    // it is done; the description-only match comes last.
    expect(res.body.tasks.map((t) => t.id)).toEqual([done.id, pricing.id, footer.id]);
  });

  it('returns task details the apps can show without another request', async () => {
    const { search, project, pricing } = await setup();
    const [task] = (await search('write the')).body.tasks;
    expect(task).toEqual({
      id: pricing.id,
      key: 'QW-1',
      title: 'Write the pricing page',
      status: { id: 'backlog', name: 'Backlog', category: 'todo', color: expect.any(String) },
      priority: 'none',
      dueDate: null,
      completedAt: null,
      parentId: null,
      project: {
        id: project.id,
        name: 'Qup Website',
        key: 'QW',
        color: project.color,
        archived: false,
      },
    });
  });

  it('jumps straight to a task by its key, however it is typed', async () => {
    const { search, footer } = await setup();
    for (const q of ['QW-2', 'qw-2', 'qw 2', 'QW2']) {
      const res = await search(q);
      expect(res.body.tasks[0]?.id, q).toBe(footer.id);
    }
  });

  it('finds projects and members', async () => {
    const { search, project, kari } = await setup();
    const byProject = await search('website');
    expect(byProject.body.projects.map((p) => p.id)).toEqual([project.id]);

    const byName = await search('kari');
    expect(byName.body.members).toEqual([
      {
        id: kari.user.id,
        name: 'Kari',
        email: kari.user.email,
        avatarUrl: null,
        role: 'member',
      },
    ]);
  });

  it('includes archived projects and their tasks, marked as archived', async () => {
    const { owner, base, project, search } = await setup();
    await owner.patch(`${base}/projects/${project.id}`, { archived: true });
    const res = await search('pricing');
    expect(res.body.tasks).toHaveLength(3);
    expect(res.body.tasks.every((t) => t.project.archived)).toBe(true);
  });

  it('treats regex characters literally', async () => {
    const { search } = await setup();
    const res = await search('.*');
    expect(res.status).toBe(200);
    expect(res.body.tasks).toEqual([]);
  });

  it('honours the limit', async () => {
    const { search } = await setup();
    const res = await search('pricing', undefined, '&limit=1');
    expect(res.body.tasks).toHaveLength(1);
  });

  it('lets guests search', async () => {
    const { search, gus } = await setup();
    const res = await search('pricing', gus);
    expect(res.status).toBe(200);
    expect(res.body.tasks).toHaveLength(3);
  });

  it('never returns another workspace', async () => {
    const { search, base } = await setup();
    const stranger = await signUp(app, 'Stranger');
    const res = await stranger.get(`${base}/search?q=pricing`);
    expect(res.status).toBe(404);

    // The stranger's own workspace has nothing from Qup DA in it.
    const own = (await stranger.get(WS)).body.workspaces[0];
    const mine = await stranger.get(`${WS}/${own.id}/search?q=pricing`);
    expect(mine.status).toBe(200);
    expect(mine.body).toMatchObject({ tasks: [], projects: [] });
    expect((await search('stranger')).body.members).toEqual([]);
  });

  it('validates the query', async () => {
    const { search, owner, base } = await setup();
    expect((await owner.get(`${base}/search`)).status).toBe(400);
    expect((await search('   ')).status).toBe(400);
    const tooMany = await search('x', undefined, '&limit=50');
    expect(tooMany.status).toBe(400);
    expect(tooMany.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('needs a login', async () => {
    const { base } = await setup();
    const res = await request(app).get(`${base}/search?q=pricing`);
    expect(res.status).toBe(401);
  });
});
