// apps/api/src/services/activity.js
import { Activity } from '../models/Activity.js';
import { User } from '../models/User.js';

const day = (d) => (d ? new Date(d).toISOString().slice(0, 10) : null);
const ids = (list = []) => list.map((x) => String(x?._id ?? x?.id ?? x));

/**
 * Compare a task before and after a change and describe what changed.
 * `before`/`after` are plain snapshots: { title, status, priority, assignees, dueDate, labels, description }.
 * `statusName(id)` turns a status id into its name.
 */
export function diffTask(before, after, statusName = (s) => s) {
  const entries = [];
  if (before.title !== after.title)
    entries.push({ type: 'title', data: { from: before.title, to: after.title } });
  if (before.status !== after.status) {
    entries.push({
      type: 'status',
      data: { from: statusName(before.status), to: statusName(after.status) },
    });
  }
  if (before.priority !== after.priority) {
    entries.push({ type: 'priority', data: { from: before.priority, to: after.priority } });
  }
  if (day(before.dueDate) !== day(after.dueDate)) {
    entries.push({ type: 'due', data: { from: day(before.dueDate), to: day(after.dueDate) } });
  }
  const [b, a] = [ids(before.assignees), ids(after.assignees)];
  const added = a.filter((x) => !b.includes(x));
  const removed = b.filter((x) => !a.includes(x));
  if (added.length || removed.length) entries.push({ type: 'assignees', data: { added, removed } });
  if ((before.labels ?? []).join('\u0000') !== (after.labels ?? []).join('\u0000')) {
    entries.push({ type: 'labels', data: { from: before.labels ?? [], to: after.labels ?? [] } });
  }
  if ((before.description ?? '') !== (after.description ?? ''))
    entries.push({ type: 'description', data: {} });
  return entries;
}

/** Snapshot the fields diffTask looks at. */
export function snapshot(task) {
  return {
    title: task.title,
    status: task.status,
    priority: task.priority,
    assignees: ids(task.assignees),
    dueDate: task.dueDate,
    labels: [...(task.labels ?? [])],
    description: task.description,
  };
}

/** Save entries for a task. Assignee ids get names attached so history reads well later. */
export async function logActivity({ task, actorId, entries }) {
  if (!entries.length) return [];
  const userIds = entries.flatMap((e) =>
    e.type === 'assignees' ? [...e.data.added, ...e.data.removed] : [],
  );
  const names = userIds.length
    ? Object.fromEntries(
        (await User.find({ _id: { $in: userIds } }, 'name')).map((u) => [u.id, u.name]),
      )
    : {};

  return Activity.insertMany(
    entries.map((e) => ({
      workspace: task.workspace,
      project: task.project,
      task: task._id,
      actor: actorId,
      type: e.type,
      data:
        e.type === 'assignees'
          ? {
              added: e.data.added.map((id) => ({ id, name: names[id] ?? 'Someone' })),
              removed: e.data.removed.map((id) => ({ id, name: names[id] ?? 'Someone' })),
            }
          : e.data,
    })),
  );
}
