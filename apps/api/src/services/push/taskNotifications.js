// apps/api/src/services/push/taskNotifications.js
// What to push when tasks change. Called after the change is saved; never awaited by requests.
import { notifyUsers } from './notify.js';

const taskData = (task, workspaceId) => ({
  type: 'task',
  taskId: String(task._id ?? task.id),
  projectId: String(task.project?._id ?? task.project),
  workspaceId: String(workspaceId),
});

const ids = (list = []) => list.map((a) => String(a?._id ?? a?.id ?? a));

/** Push to people newly assigned to a task (not to the person who assigned them). */
export function notifyAssigned({ actor, task, assigneeIds, workspaceId }) {
  if (!assigneeIds.length) return Promise.resolve(0);
  return notifyUsers(
    assigneeIds,
    {
      title: 'Assigned to you',
      body: `${actor.name} assigned you ${task.key}: ${task.title}`,
      data: taskData(task, workspaceId),
    },
    { setting: 'assigned', exclude: actor._id ?? actor.id, actorId: actor._id ?? actor.id },
  );
}

/** Push to a task's assignees when it moves to another column. */
export function notifyStatusChanged({ actor, task, status, workspaceId }) {
  return notifyUsers(
    ids(task.assignees),
    {
      title: `${task.key} → ${status.name}`,
      body: `${actor.name} moved “${task.title}”`,
      data: taskData(task, workspaceId),
    },
    { setting: 'statusChanged', exclude: actor._id ?? actor.id, actorId: actor._id ?? actor.id },
  );
}

/** Push to everyone involved in a task (assignees, creator, earlier commenters) except the author. */
export function notifyCommented({ actor, task, comment, participantIds, workspaceId }) {
  const preview = comment.body.length > 140 ? `${comment.body.slice(0, 140)}…` : comment.body;
  return notifyUsers(
    participantIds,
    {
      title: `${actor.name} commented on ${task.key}`,
      body: preview,
      data: taskData(task, workspaceId),
    },
    { setting: 'comments', exclude: actor._id ?? actor.id, actorId: actor._id ?? actor.id },
  );
}

/** Ids in `next` that weren't in `previous`. */
export function addedIds(previous = [], next = []) {
  const before = new Set(ids(previous));
  return ids(next).filter((id) => !before.has(id));
}
