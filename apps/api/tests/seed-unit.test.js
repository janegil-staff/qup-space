// apps/api/tests/seed-unit.test.js
// The demo data is built without a database, so it can be checked here: every document must pass
// the real Mongoose validation, and the data must be consistent the way the API would leave it.
import { DEFAULT_STATUSES } from '@qup-space/shared';
import { describe, expect, it } from 'vitest';
import { DEMO_EMAIL } from '../src/seed/content.js';
import { buildDemoData } from '../src/seed/demoData.js';
import { COLLECTIONS, isLocalDatabase, toDocuments } from '../src/seed/run.js';

const now = new Date('2026-12-14T12:30:00Z');
const passwordHash = `$2b$12$${'x'.repeat(53)}`;
const data = buildDemoData({ now, passwordHash });
const ids = (list) => new Set(list.map((d) => String(d._id)));
const today = Date.UTC(2026, 11, 14);
const DAY = 24 * 60 * 60 * 1000;

describe('demo data', () => {
  it('passes Mongoose validation for every collection', async () => {
    for (const [name, Model] of COLLECTIONS) {
      expect(data[name].length, name).toBeGreaterThan(0);
      await expect(toDocuments(Model, data[name]), name).resolves.toHaveLength(data[name].length);
    }
  });

  it('has a lot to look at', () => {
    expect(data.projects.length).toBeGreaterThanOrEqual(8);
    expect(data.tasks.length).toBeGreaterThanOrEqual(120);
    expect(data.comments.length).toBeGreaterThanOrEqual(30);
    expect(data.activities.length).toBeGreaterThan(data.tasks.length);
  });

  it('only references documents that exist', () => {
    const users = ids(data.users);
    const workspaces = ids(data.workspaces);
    const projects = ids(data.projects);
    const tasks = ids(data.tasks);
    for (const m of data.memberships) {
      expect(users.has(String(m.user))).toBe(true);
      expect(workspaces.has(String(m.workspace))).toBe(true);
    }
    for (const t of data.tasks) {
      expect(projects.has(String(t.project))).toBe(true);
      if (t.parent) expect(tasks.has(String(t.parent))).toBe(true);
    }
    for (const c of [...data.comments, ...data.activities]) {
      expect(tasks.has(String(c.task))).toBe(true);
    }
  });

  it('numbers tasks per project like the API: 1..n, unique keys, counter at n', () => {
    for (const p of data.projects) {
      const tasks = data.tasks.filter((t) => t.project === p._id);
      expect(tasks.map((t) => t.number)).toEqual(tasks.map((_, i) => i + 1));
      expect(new Set(tasks.map((t) => t.key)).size).toBe(tasks.length);
      expect(tasks.every((t) => t.key === `${p.key}-${t.number}`)).toBe(true);
      expect(p.taskCounter).toBe(tasks.length);
    }
  });

  it('keeps task keys unique per workspace and slugs unique overall', () => {
    for (const w of data.workspaces) {
      const keys = data.projects.filter((p) => p.workspace === w._id).map((p) => p.key);
      expect(new Set(keys).size).toBe(keys.length);
    }
    expect(new Set(data.workspaces.map((w) => w.slug)).size).toBe(data.workspaces.length);
    expect(new Set(data.users.map((u) => u.email)).size).toBe(data.users.length);
  });

  it('uses real statuses, and completedAt matches the done column', () => {
    const valid = new Set(DEFAULT_STATUSES.map((s) => s.id));
    for (const t of data.tasks) {
      expect(valid.has(t.status)).toBe(true);
      expect(Boolean(t.completedAt)).toBe(t.status === 'done');
    }
  });

  it('gives every column its own order values', () => {
    const seen = new Set();
    for (const t of data.tasks) {
      const slot = `${t.project}:${t.status}:${t.parent ?? ''}:${t.order}`;
      expect(seen.has(slot), slot).toBe(false);
      seen.add(slot);
    }
  });

  it('only assigns and quotes people who belong to the workspace', () => {
    const roles = new Map(data.memberships.map((m) => [`${m.workspace}:${m.user}`, m.role]));
    for (const t of data.tasks) {
      for (const a of t.assignees) {
        const role = roles.get(`${t.workspace}:${a}`);
        expect(role).toBeDefined();
        expect(role).not.toBe('guest');
      }
    }
    for (const c of data.comments) {
      expect(roles.has(`${c.workspace}:${c.author}`)).toBe(true);
      for (const m of c.mentions ?? []) expect(roles.has(`${c.workspace}:${m}`)).toBe(true);
    }
    for (const a of data.activities) expect(roles.has(`${a.workspace}:${a.actor}`)).toBe(true);
  });

  it('never puts anything in the future', () => {
    const all = Object.values(data).flat();
    for (const doc of all) {
      for (const field of ['createdAt', 'updatedAt', 'completedAt', 'joinedAt', 'readAt']) {
        if (doc[field]) expect(doc[field].getTime(), field).toBeLessThanOrEqual(now.getTime());
      }
    }
    for (const t of data.tasks) {
      expect(t.updatedAt.getTime()).toBeGreaterThanOrEqual(t.createdAt.getTime());
    }
  });

  it('gives the demo user a busy Today screen and inbox', () => {
    const maja = data.users.find((u) => u.email === DEMO_EMAIL);
    const mine = data.tasks.filter(
      (t) => !t.parent && !t.completedAt && t.assignees.includes(maja._id),
    );
    const due = (fn) => mine.filter((t) => t.dueDate && fn(t.dueDate.getTime() - today)).length;
    expect(mine.length).toBeGreaterThanOrEqual(15);
    expect(due((d) => d < 0)).toBeGreaterThanOrEqual(2); // overdue
    expect(due((d) => d === 0)).toBeGreaterThanOrEqual(2); // today
    expect(due((d) => d > 0 && d <= 7 * DAY)).toBeGreaterThanOrEqual(4); // this week

    const inbox = data.notifications;
    expect(inbox.length).toBeGreaterThanOrEqual(15);
    expect(inbox.every((n) => n.user === maja._id)).toBe(true);
    expect(inbox.filter((n) => !n.readAt)).toHaveLength(7);
    expect(new Set(inbox.map((n) => n.type))).toEqual(
      new Set(['assigned', 'statusChanged', 'comments', 'mentions', 'dueToday']),
    );
  });

  it('turns @names in comments into real mentions', () => {
    const withMentions = data.comments.filter((c) => c.mentions?.length);
    expect(withMentions.length).toBeGreaterThanOrEqual(5);
    for (const c of withMentions) {
      expect(c.body).toMatch(/<@[a-f0-9]{24}>/);
      expect(c.body).not.toMatch(/(^|\s)@[a-z]+\b/);
    }
    const mentionNote = data.notifications.find((n) => n.type === 'mentions');
    expect(mentionNote.title).toMatch(/mentioned you on [A-Z]+-\d+/);
    expect(mentionNote.body).toMatch(/@Maja Lund/);
    expect(mentionNote.body).not.toMatch(/<@/);
  });

  it('archives the offsite project with everything done', () => {
    const offsite = data.projects.find((p) => p.key === 'OFF');
    expect(offsite.archivedAt).toBeInstanceOf(Date);
    const tasks = data.tasks.filter((t) => t.project === offsite._id);
    expect(tasks.every((t) => t.status === 'done')).toBe(true);
  });

  it('builds the same content every time', () => {
    const again = buildDemoData({ now, passwordHash });
    const shape = (d) => d.tasks.map((t) => [t.key, t.title, t.status, t.priority, t.dueDate]);
    expect(shape(again)).toEqual(shape(data));
  });

  it('adds a load-test project with --large', async () => {
    const big = buildDemoData({ now, passwordHash, large: 300 });
    const load = big.projects.find((p) => p.key === 'LOAD');
    expect(big.tasks.filter((t) => t.project === load._id)).toHaveLength(300);
    await expect(toDocuments(COLLECTIONS[4][1], big.tasks)).resolves.toHaveLength(big.tasks.length);
  });
});

describe('isLocalDatabase', () => {
  it('accepts local and docker databases only', () => {
    expect(isLocalDatabase('mongodb://127.0.0.1:27017/qup-space')).toBe(true);
    expect(isLocalDatabase('mongodb://localhost/qup')).toBe(true);
    expect(isLocalDatabase('mongodb://user:pw@mongo:27017/qup')).toBe(true);
    expect(isLocalDatabase('mongodb+srv://user:pw@cluster0.abcde.mongodb.net/qup')).toBe(false);
    expect(isLocalDatabase('mongodb://db.example.com:27017/qup')).toBe(false);
  });
});
