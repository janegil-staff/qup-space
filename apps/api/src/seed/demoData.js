// apps/api/src/seed/demoData.js
// Builds the demo account as plain documents, one array per collection. No database access here,
// so the whole thing can be checked in unit tests; run.js writes it to MongoDB.
import { DEFAULT_STATUSES, PRIORITIES, mentionsToText } from '@qup-space/shared';
import mongoose from 'mongoose';
import { ORDER_STEP } from '../services/ordering.js';
import { COMMENT_POOL, PEOPLE, WORKSPACES } from './content.js';

const DAY = 24 * 60 * 60 * 1000;
const HOUR = 60 * 60 * 1000;
const FLOW = ['todo', 'in_progress', 'in_review', 'done'];

/** Small seeded random generator (mulberry32), so every run builds the same content. */
function random(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    int: (min, max) => min + Math.floor(next() * (max - min + 1)),
    pick: (list) => list[Math.floor(next() * list.length)],
    chance: (p) => next() < p,
  };
}

const isoDay = (date) => (date ? date.toISOString().slice(0, 10) : null);

/**
 * @param {object} options
 * @param {Date} [options.now] what "today" is; due dates and history are placed around it
 * @param {string} options.passwordHash bcrypt hash used for every demo user
 * @param {number} [options.large] add a "Load test" project with this many extra tasks
 */
export function buildDemoData({ now = new Date(), passwordHash, large = 0 }) {
  if (!passwordHash) throw new Error('buildDemoData needs a passwordHash');
  const r = random(20261214);
  const id = () => new mongoose.Types.ObjectId();
  const at = (ms) => new Date(Math.min(ms, now.getTime()));
  // Due dates are stored as UTC midnight, like the apps send them ("2026-12-14").
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const dueIn = (days) => new Date(today + days * DAY);

  const out = {
    users: [],
    workspaces: [],
    memberships: [],
    projects: [],
    tasks: [],
    comments: [],
    activities: [],
    notifications: [],
  };

  // ------------------------------------------------------------ people
  const people = {};
  PEOPLE.forEach((p, i) => {
    const createdAt = new Date(now.getTime() - (120 - i) * DAY);
    const user = {
      _id: id(),
      name: p.name,
      email: p.email,
      passwordHash,
      emailVerifiedAt: new Date(createdAt.getTime() + HOUR),
      lastLoginAt: new Date(now.getTime() - r.int(1, 48) * HOUR),
      createdAt,
      updatedAt: createdAt,
    };
    people[p.key] = user;
    out.users.push(user);
  });
  const ref = (key) => {
    if (!people[key]) throw new Error(`Unknown person "${key}" in seed content`);
    return people[key];
  };

  const workspaceSpecs = large
    ? WORKSPACES.map((w) =>
        w.key === 'northwind' ? { ...w, projects: [...w.projects, loadTestProject(large, r)] } : w,
      )
    : WORKSPACES;

  // Things that end up in Maja's inbox, collected while tasks are built.
  const inbox = [];
  const maja = people.maja;

  for (const [wi, ws] of workspaceSpecs.entries()) {
    const wsCreated = new Date(now.getTime() - (100 - wi * 10) * DAY);
    const workspace = {
      _id: id(),
      name: ws.name,
      slug: ws.slug,
      owner: ref(ws.owner)._id,
      color: ws.color,
      plan: 'free',
      createdAt: wsCreated,
      updatedAt: wsCreated,
    };
    out.workspaces.push(workspace);

    const roles = { [ws.owner]: 'owner', ...ws.members };
    const memberKeys = Object.keys(roles);
    Object.entries(roles).forEach(([key, role], i) => {
      const joinedAt = new Date(wsCreated.getTime() + i * 2 * DAY);
      out.memberships.push({
        _id: id(),
        workspace: workspace._id,
        user: ref(key)._id,
        role,
        joinedAt,
        updatedAt: joinedAt,
      });
    });
    const canEdit = memberKeys.filter((k) => roles[k] !== 'guest');

    for (const [pi, spec] of ws.projects.entries()) {
      const projCreated = new Date(wsCreated.getTime() + (pi * 3 + 1) * DAY);
      const archivedAt = spec.archivedDaysAgo
        ? new Date(now.getTime() - spec.archivedDaysAgo * DAY)
        : null;
      const end = (archivedAt ?? now).getTime();
      const statuses = DEFAULT_STATUSES.map((s) => ({ ...s }));
      const statusName = Object.fromEntries(statuses.map((s) => [s.id, s.name]));
      const team = (spec.team ?? canEdit).filter((k) => canEdit.includes(k));
      const project = {
        _id: id(),
        workspace: workspace._id,
        name: spec.name,
        key: spec.key,
        description: spec.description ?? '',
        color: spec.color,
        statuses,
        taskCounter: 0,
        createdBy: ref(ws.owner)._id,
        archivedAt,
        createdAt: projCreated,
        updatedAt: archivedAt ?? projCreated,
      };
      out.projects.push(project);

      const columnSize = {};
      const nextOrder = (status, parent) => {
        const k = `${status}:${parent ?? ''}`;
        columnSize[k] = (columnSize[k] ?? 0) + 1;
        return columnSize[k] * ORDER_STEP;
      };

      const addTask = ({ title, opts, parent = null, createdAt, creator }) => {
        project.taskCounter += 1;
        const status = opts.s ?? pickStatus(r);
        const done = status === 'done';
        const assignees = opts.a
          ? opts.a.filter((k) => canEdit.includes(k)).map((k) => ref(k)._id)
          : status === 'backlog' && r.chance(0.6)
            ? []
            : [ref(r.pick(team))._id];
        let dueDate;
        if (opts.due !== undefined) dueDate = opts.due === null ? null : dueIn(opts.due);
        else if (done || archivedAt) dueDate = r.chance(0.5) ? dueIn(-r.int(2, 30)) : null;
        else dueDate = r.chance(0.55) ? dueIn(r.int(-3, 25)) : null;
        if (archivedAt && dueDate && dueDate > archivedAt) dueDate = null;

        const completedAt = done
          ? at(Math.max(createdAt.getTime() + 2 * HOUR, end - r.int(1, 30) * DAY))
          : null;
        // Open tasks were touched recently (the last two weeks), like on a live board.
        const updatedAt = completedAt
          ? completedAt
          : at(Math.max(createdAt.getTime() + HOUR, end - r.next() * 14 * DAY));
        const task = {
          _id: id(),
          workspace: workspace._id,
          project: project._id,
          number: project.taskCounter,
          key: `${spec.key}-${project.taskCounter}`,
          title,
          description: opts.d ?? '',
          status,
          priority: opts.p ?? (parent ? 'none' : pickPriority(r)),
          assignees,
          labels: opts.l ?? [],
          dueDate,
          order: nextOrder(status, parent),
          parent,
          createdBy: creator._id,
          completedAt,
          dueReminderAt: null,
          createdAt,
          updatedAt,
        };
        out.tasks.push(task);
        return task;
      };

      const specs = spec.tasks;
      specs.forEach(([title, opts], ti) => {
        // Spread creation over the project's life, oldest first.
        const span = Math.max(end - projCreated.getTime() - 3 * DAY, DAY);
        const createdAt = new Date(
          projCreated.getTime() + (ti / Math.max(specs.length, 1)) * span + r.int(0, 20) * HOUR,
        );
        // In a team, tasks are often created by someone else than the person doing them.
        const firstAssignee = opts.a?.find((k) => canEdit.includes(k));
        const creator = ref(firstAssignee && r.chance(0.4) ? firstAssignee : r.pick(team));
        const task = addTask({ title, opts, createdAt, creator });

        // Subtasks ("x " = done), numbered after their parent like the API does.
        for (const [si, raw] of (opts.sub ?? []).entries()) {
          const subDone = raw.startsWith('x ');
          const subCreated = new Date(createdAt.getTime() + (si + 1) * HOUR);
          addTask({
            title: subDone ? raw.slice(2) : raw,
            opts: {
              s: subDone ? 'done' : 'todo',
              a: task.assignees.length ? [keyOf(people, task.assignees[0])] : [],
              due: null,
            },
            parent: task._id,
            createdAt: subCreated,
            creator,
          });
        }

        buildHistory({
          task,
          creator,
          team,
          statusName,
          people,
          out,
          r,
          now,
          inbox,
          maja,
          brief: opts.load,
        });
        if (!opts.load) {
          buildComments({ task, opts, team, members: memberKeys, ref, out, r, now, inbox, maja });
        }
      });
    }
  }

  // Due-today summary, like the morning push.
  const majaToday = out.tasks.filter(
    (t) =>
      !t.parent &&
      !t.completedAt &&
      t.assignees.includes(maja._id) &&
      t.dueDate?.getTime() === today,
  );
  if (majaToday.length) {
    const first = majaToday[0];
    inbox.push({
      at: new Date(Math.min(today + 7 * HOUR, now.getTime() - 5 * 60 * 1000)),
      workspace: first.workspace,
      actor: null,
      type: 'dueToday',
      title: majaToday.length === 1 ? 'Due today' : `${majaToday.length} tasks due today`,
      body:
        majaToday.length === 1
          ? `${first.key}: ${first.title}`
          : majaToday
              .slice(0, 3)
              .map((t) => t.title)
              .join(' · ') + (majaToday.length > 3 ? ' …' : ''),
      data:
        majaToday.length === 1
          ? taskData(first)
          : { type: 'today', workspaceId: String(first.workspace) },
    });
  }

  // Newest 40 inbox entries from the last two months; the newest 7 are unread.
  inbox
    .filter((n) => n.at.getTime() > now.getTime() - 60 * DAY && n.at <= now)
    .sort((a, b) => b.at - a.at)
    .slice(0, 40)
    .forEach((n, i) => {
      out.notifications.push({
        _id: id(),
        user: maja._id,
        workspace: n.workspace,
        actor: n.actor,
        type: n.type,
        title: n.title,
        body: n.body,
        data: n.data,
        readAt: i < 7 ? null : new Date(n.at.getTime() + HOUR),
        createdAt: n.at,
      });
    });

  return out;
}

// ------------------------------------------------------------ helpers

function keyOf(people, userId) {
  return Object.keys(people).find((k) => people[k]._id === userId);
}

function pickStatus(r) {
  const x = r.next();
  if (x < 0.2) return 'backlog';
  if (x < 0.45) return 'todo';
  if (x < 0.65) return 'in_progress';
  if (x < 0.75) return 'in_review';
  return 'done';
}

function pickPriority(r) {
  const x = r.next();
  if (x < 0.25) return 'none';
  if (x < 0.5) return 'low';
  if (x < 0.8) return 'medium';
  if (x < 0.95) return 'high';
  return PRIORITIES.at(-1); // urgent
}

function taskData(task) {
  return {
    type: 'task',
    taskId: String(task._id),
    projectId: String(task.project),
    workspaceId: String(task.workspace),
  };
}

/** The activity a task would have collected: created, assigned, priority, due, labels, moves. */
function buildHistory({
  task,
  creator,
  team,
  statusName,
  people,
  out,
  r,
  now,
  inbox,
  maja,
  brief,
}) {
  const t0 = task.createdAt.getTime();
  const span = Math.max(task.updatedAt.getTime() - t0, HOUR);
  const entry = (offset, actor, type, data) =>
    out.activities.push({
      _id: new mongoose.Types.ObjectId(),
      workspace: task.workspace,
      project: task.project,
      task: task._id,
      actor: actor._id,
      type,
      data,
      createdAt: new Date(Math.min(t0 + offset, now.getTime())),
    });

  entry(0, creator, 'created', {});
  if (task.parent || brief) return; // subtasks and load-test tasks only get "created"

  if (task.assignees.length) {
    const added = task.assignees.map((uid) => {
      const person = people[keyOf(people, uid)];
      return { id: String(uid), name: person.name };
    });
    entry(5 * 60 * 1000, creator, 'assignees', { added, removed: [] });
    if (task.assignees.includes(maja._id) && creator._id !== maja._id) {
      inbox.push({
        at: new Date(Math.min(t0 + 5 * 60 * 1000, now.getTime())),
        workspace: task.workspace,
        actor: creator._id,
        type: 'assigned',
        title: 'Assigned to you',
        body: `${creator.name} assigned you ${task.key}: ${task.title}`,
        data: taskData(task),
      });
    }
  }
  if (task.priority !== 'none') {
    entry(6 * 60 * 1000, creator, 'priority', { from: 'none', to: task.priority });
  }
  if (task.dueDate) entry(7 * 60 * 1000, creator, 'due', { from: null, to: isoDay(task.dueDate) });
  if (task.labels.length) entry(8 * 60 * 1000, creator, 'labels', { from: [], to: task.labels });

  // Moves along To do → In progress → In review → Done, up to the task's status.
  const target = FLOW.indexOf(task.status);
  if (target > 0) {
    // The assignee moves the card along; review and done are often a teammate's call.
    const assignee = people[keyOf(people, task.assignees[0])] ?? creator;
    const others = team.map((k) => people[k]).filter((p) => p._id !== assignee._id);
    for (let step = 1; step <= target; step++) {
      if (FLOW[step] === 'in_review' && task.status === 'done' && r.chance(0.5)) continue;
      const mover = step >= 2 && others.length && r.chance(0.5) ? r.pick(others) : assignee;
      const offset = step === target ? span : (span * step) / (target + 1);
      const from = statusName[FLOW[step - 1]];
      const to = statusName[FLOW[step]];
      entry(offset, mover, 'status', { from, to });
      const at = new Date(Math.min(t0 + offset, now.getTime()));
      if (task.assignees.includes(maja._id) && mover._id !== maja._id) {
        inbox.push({
          at,
          workspace: task.workspace,
          actor: mover._id,
          type: 'statusChanged',
          title: `${task.key} → ${to}`,
          body: `${mover.name} moved “${task.title}”`,
          data: taskData(task),
        });
      }
    }
  }
}

/** Scripted comments from content.js, plus a little chatter on some other tasks. */
function buildComments({ task, opts, team, members, ref, out, r, now, inbox, maja }) {
  // Anyone in the workspace can comment, guests included.
  let thread = (opts.c ?? []).filter(([who]) => members.includes(who));
  if (!opts.c && task.status !== 'backlog' && r.chance(0.35)) {
    thread = Array.from({ length: r.int(1, 2) }, () => [r.pick(team), r.pick(COMMENT_POOL)]);
  }
  if (!thread.length) return;

  const start = task.createdAt.getTime() + 2 * HOUR;
  const stop = Math.max(Math.min(task.updatedAt.getTime(), now.getTime() - HOUR), start + HOUR);
  const step = (stop - start) / (thread.length + 1);
  const involved = new Set([String(task.createdBy), ...task.assignees.map(String)]);

  thread.forEach(([who, raw], i) => {
    const author = ref(who);
    const createdAt = new Date(Math.min(start + step * (i + 1), now.getTime() - 60 * 1000));
    // "@ida" → <@id> for people in the workspace, like the apps send it.
    const mentioned = [];
    const body = raw.replace(/@([a-z]+)\b/g, (match, key) => {
      if (!members.includes(key)) return match;
      const user = ref(key);
      if (!mentioned.includes(user)) mentioned.push(user);
      return `<@${user._id}>`;
    });
    out.comments.push({
      _id: new mongoose.Types.ObjectId(),
      workspace: task.workspace,
      project: task.project,
      task: task._id,
      author: author._id,
      body,
      mentions: mentioned.map((u) => u._id),
      editedAt: null,
      createdAt,
      updatedAt: createdAt,
    });

    // Maja hears about it like the API would tell her: "mentioned you" wins over "commented".
    const names = new Map(mentioned.map((u) => [String(u._id), u.name]));
    const text = mentionsToText(body, (id) => names.get(id) ?? null);
    const preview = text.length > 140 ? `${text.slice(0, 140)}…` : text;
    const majaMentioned = mentioned.includes(maja);
    if (author._id !== maja._id && (majaMentioned || involved.has(String(maja._id)))) {
      inbox.push({
        at: createdAt,
        workspace: task.workspace,
        actor: author._id,
        type: majaMentioned ? 'mentions' : 'comments',
        title: majaMentioned
          ? `${author.name} mentioned you on ${task.key}`
          : `${author.name} commented on ${task.key}`,
        body: preview,
        data: taskData(task),
      });
    }
    involved.add(String(author._id));
  });
}

/** A big generated project for trying the board, list and search with lots of tasks. */
function loadTestProject(count, r) {
  const verbs = [
    'Fix',
    'Add',
    'Refactor',
    'Test',
    'Document',
    'Design',
    'Review',
    'Remove',
    'Speed up',
    'Translate',
  ];
  const things = [
    'login form',
    'invoice PDF',
    'search index',
    'settings page',
    'push token cleanup',
    'CSV export',
    'avatar upload',
    'billing webhook',
    'onboarding flow',
    'error messages',
    'date picker',
    'audit log',
    'rate limits',
    'email templates',
    'board filters',
    'mobile menu',
  ];
  const labels = ['bug', 'frontend', 'backend', 'design', 'performance', 'a11y', 'docs'];
  const tasks = Array.from({ length: count }, (_, i) => [
    `${r.pick(verbs)} ${r.pick(things)} #${i + 1}`,
    { l: r.chance(0.6) ? [r.pick(labels)] : [], load: true },
  ]);
  return {
    name: 'Load test',
    key: 'LOAD',
    color: '#ef4444',
    description: `Generated with --large: ${count} tasks for trying big boards, lists and search.`,
    team: ['maja', 'ida', 'jonas', 'sara', 'emil', 'nora', 'amir'],
    tasks,
  };
}
