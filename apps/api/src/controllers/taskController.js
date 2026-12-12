// apps/api/src/controllers/taskController.js
import { Activity } from '../models/Activity.js';
import { Comment } from '../models/Comment.js';
import { Membership } from '../models/Membership.js';
import { Task } from '../models/Task.js';
import { diffTask, logActivity, snapshot } from '../services/activity.js';
import { ORDER_STEP, orderBetween } from '../services/ordering.js';
import { nextTaskNumber } from '../services/projectService.js';
import { env } from '../config/env.js';
import { publishTask, publishTaskDeleted } from '../realtime/publish.js';
import {
  addedIds,
  notifyAssigned,
  notifyStatusChanged,
} from '../services/push/taskNotifications.js';
import { AppError } from '../utils/AppError.js';

const ASSIGNEE_FIELDS = 'name email avatarUrl';

// ---------------------------------------------------------------- helpers

/**
 * Run push notifications without delaying the response in production.
 * Tests wait for them so they can check what was sent.
 */
async function notifyLater(send) {
  if (env.isTest) await send();
  else send().catch(() => {});
}

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function requireStatus(project, statusId) {
  const status = project.findStatus(statusId);
  if (!status) {
    throw AppError.badRequest(
      `Unknown status "${statusId}" for this project`,
      undefined,
      'INVALID_STATUS',
    );
  }
  return status;
}

/** completedAt follows the status category. */
function applyStatus(task, status) {
  task.status = status.id;
  if (status.category === 'done') task.completedAt ??= new Date();
  else task.completedAt = null;
}

async function requireMembers(workspaceId, userIds) {
  if (!userIds.length) return;
  const count = await Membership.countDocuments({ workspace: workspaceId, user: { $in: userIds } });
  if (count !== userIds.length) {
    throw AppError.badRequest(
      'Assignees must be members of this workspace',
      undefined,
      'INVALID_ASSIGNEE',
    );
  }
}

/** Order value at the end of a column. */
async function endOfColumn(projectId, statusId, parentId = null) {
  const last = await Task.findOne({ project: projectId, status: statusId, parent: parentId })
    .sort({ order: -1 })
    .select('order');
  return (last?.order ?? 0) + ORDER_STEP;
}

/** Renumber a column 1024, 2048, … (keeping its current order). */
async function rebalance(projectId, statusId, parentId, excludeId) {
  const tasks = await Task.find({
    project: projectId,
    status: statusId,
    parent: parentId,
    _id: { $ne: excludeId },
  })
    .sort({ order: 1, number: 1 })
    .select('_id');
  if (!tasks.length) return;
  await Task.bulkWrite(
    tasks.map((t, i) => ({
      updateOne: { filter: { _id: t._id }, update: { $set: { order: (i + 1) * ORDER_STEP } } },
    })),
  );
}

async function withCounts(tasks) {
  if (!tasks.length) return [];
  const taskIds = tasks.map((t) => t._id);
  const [rows, commentRows] = await Promise.all([
    Task.aggregate([
      { $match: { parent: { $in: taskIds } } },
      {
        $group: {
          _id: '$parent',
          total: { $sum: 1 },
          done: { $sum: { $cond: [{ $ne: ['$completedAt', null] }, 1, 0] } },
        },
      },
    ]),
    Comment.aggregate([
      { $match: { task: { $in: taskIds } } },
      { $group: { _id: '$task', n: { $sum: 1 } } },
    ]),
  ]);
  const counts = Object.fromEntries(rows.map((r) => [r._id.toString(), r]));
  const comments = Object.fromEntries(commentRows.map((r) => [r._id.toString(), r.n]));
  return tasks.map((t) => ({
    ...t.toJSON(),
    subtaskCount: { total: counts[t.id]?.total ?? 0, done: counts[t.id]?.done ?? 0 },
    commentCount: comments[t.id] ?? 0,
  }));
}

const statusNamer = (project) => (id) => project.findStatus(id)?.name ?? id;

// ---------------------------------------------------------------- handlers

/** Tasks in a project. Top-level tasks by default; `?parentId=<id>` for subtasks. */
export async function list(req, res) {
  const { status, assignee, priority, label, q, parentId } = req.validatedQuery;
  const filter = { project: req.project._id };

  filter.parent = parentId && parentId !== 'none' ? parentId : null;
  if (status) filter.status = status;
  if (priority) filter.priority = priority;
  if (label) filter.labels = label;
  if (assignee) filter.assignees = assignee === 'me' ? req.user._id : assignee;
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ title: rx }, { key: rx }];
  }

  const tasks = await Task.find(filter)
    .sort({ order: 1, number: 1 })
    .populate('assignees', ASSIGNEE_FIELDS);
  res.json({ tasks: await withCounts(tasks) });
}

export async function create(req, res) {
  const project = req.project;
  if (project.archivedAt) {
    throw AppError.badRequest('This project is archived', undefined, 'PROJECT_ARCHIVED');
  }
  const { title, description, priority, assignees, labels, dueDate, parentId } = req.body;
  const status = req.body.status
    ? requireStatus(project, req.body.status)
    : project.defaultStatus();

  let parent = null;
  if (parentId) {
    parent = await Task.findOne({ _id: parentId, project: project._id });
    if (!parent || parent.parent) {
      throw AppError.badRequest(
        'Subtasks need a top-level task in the same project',
        undefined,
        'INVALID_PARENT',
      );
    }
  }

  await requireMembers(req.workspace._id, assignees);

  const number = await nextTaskNumber(project._id);
  const task = new Task({
    workspace: req.workspace._id,
    project: project._id,
    number,
    key: `${project.key}-${number}`,
    title,
    description,
    priority,
    assignees,
    labels,
    dueDate: dueDate ? new Date(dueDate) : null,
    parent: parent?._id ?? null,
    createdBy: req.user._id,
    order: await endOfColumn(project._id, status.id, parent?._id ?? null),
  });
  applyStatus(task, status);
  await task.save();
  await logActivity({ task, actorId: req.user._id, entries: [{ type: 'created', data: {} }] });
  await task.populate('assignees', ASSIGNEE_FIELDS);

  const [view] = await withCounts([task]);
  publishTask(req, 'task:created', view);
  await notifyLater(() =>
    notifyAssigned({
      actor: req.user,
      task,
      assigneeIds: addedIds([], assignees),
      workspaceId: req.workspace._id,
    }),
  );
  res.status(201).json({ task: view });
}

export async function get(req, res) {
  await req.task.populate('assignees', ASSIGNEE_FIELDS);
  const subtasks = await Task.find({ parent: req.task._id })
    .sort({ order: 1, number: 1 })
    .populate('assignees', ASSIGNEE_FIELDS);
  const [view] = await withCounts([req.task]);

  res.json({
    task: {
      ...view,
      subtasks: subtasks.map((s) => s.toJSON()),
      project: {
        id: req.project.id,
        name: req.project.name,
        key: req.project.key,
        color: req.project.color,
        statuses: req.project.statuses,
      },
    },
  });
}

export async function update(req, res) {
  const task = req.task;
  const { title, description, priority, assignees, labels, dueDate } = req.body;
  const previousAssignees = [...task.assignees];
  const before = snapshot(task);
  let newStatus = null;

  if (title !== undefined) task.title = title;
  if (description !== undefined) task.description = description;
  if (priority !== undefined) task.priority = priority;
  if (labels !== undefined) task.labels = labels;
  if (dueDate !== undefined) {
    task.dueDate = dueDate ? new Date(dueDate) : null;
    task.dueReminderAt = null; // a new date gets its own reminder
  }
  if (assignees !== undefined) {
    await requireMembers(req.workspace._id, assignees);
    task.assignees = assignees;
  }
  if (req.body.status !== undefined && req.body.status !== task.status) {
    newStatus = requireStatus(req.project, req.body.status);
    task.order = await endOfColumn(req.project._id, newStatus.id, task.parent);
    applyStatus(task, newStatus);
  }

  await task.save();
  await logActivity({
    task,
    actorId: req.user._id,
    entries: diffTask(before, snapshot(task), statusNamer(req.project)),
  });
  await task.populate('assignees', ASSIGNEE_FIELDS);
  const [view] = await withCounts([task]);
  publishTask(req, 'task:updated', view);
  const workspaceId = req.workspace._id;
  await notifyLater(() =>
    Promise.all([
      assignees !== undefined &&
        notifyAssigned({
          actor: req.user,
          task,
          assigneeIds: addedIds(previousAssignees, assignees),
          workspaceId,
        }),
      newStatus && notifyStatusChanged({ actor: req.user, task, status: newStatus, workspaceId }),
    ]),
  );
  res.json({ task: view });
}

/**
 * Drag and drop: put the task in `status`, between `afterId` (the task above)
 * and `beforeId` (the task below). Without neighbours it goes to the end.
 */
export async function move(req, res) {
  const task = req.task;
  const status = requireStatus(req.project, req.body.status);
  const { afterId, beforeId } = req.body;

  async function neighbour(id) {
    if (!id) return null;
    if (id === task.id) {
      throw AppError.badRequest(
        'A task cannot be placed next to itself',
        undefined,
        'INVALID_POSITION',
      );
    }
    const other = await Task.findOne({
      _id: id,
      project: task.project,
      status: status.id,
      parent: task.parent,
    }).select('order');
    if (!other) {
      throw AppError.badRequest(
        'Neighbour task must be in the same column',
        undefined,
        'INVALID_POSITION',
      );
    }
    return other;
  }

  let order;
  if (!afterId && !beforeId) {
    order =
      task.status === status.id
        ? task.order
        : await endOfColumn(task.project, status.id, task.parent);
  } else {
    let [above, below] = await Promise.all([neighbour(afterId), neighbour(beforeId)]);
    if (above && below && above.order >= below.order) {
      throw AppError.badRequest('afterId must be above beforeId', undefined, 'INVALID_POSITION');
    }
    order = orderBetween(above?.order ?? null, below?.order ?? null);
    if (order === null) {
      await rebalance(task.project, status.id, task.parent, task._id);
      [above, below] = await Promise.all([neighbour(afterId), neighbour(beforeId)]);
      order = orderBetween(above?.order ?? null, below?.order ?? null);
    }
  }

  const statusChanged = task.status !== status.id;
  const fromStatus = task.status;
  task.order = order;
  applyStatus(task, status);
  await task.save();
  if (statusChanged) {
    const name = statusNamer(req.project);
    await logActivity({
      task,
      actorId: req.user._id,
      entries: [{ type: 'status', data: { from: name(fromStatus), to: status.name } }],
    });
  }
  await task.populate('assignees', ASSIGNEE_FIELDS);
  const [view] = await withCounts([task]);
  publishTask(req, 'task:updated', view);
  if (statusChanged) {
    await notifyLater(() =>
      notifyStatusChanged({ actor: req.user, task, status, workspaceId: req.workspace._id }),
    );
  }
  res.json({ task: view });
}

export async function remove(req, res) {
  const ids = [req.task._id, ...(await Task.find({ parent: req.task._id }).distinct('_id'))];
  await Promise.all([
    Task.deleteMany({ _id: { $in: ids } }),
    Comment.deleteMany({ task: { $in: ids } }),
    Activity.deleteMany({ task: { $in: ids } }),
  ]);
  publishTaskDeleted(req, req.task);
  res.status(204).end();
}

/** Open tasks assigned to the current user across the workspace, soonest due first. */
export async function mine(req, res) {
  const tasks = await Task.find({
    workspace: req.workspace._id,
    assignees: req.user._id,
    completedAt: null,
  })
    .limit(200)
    .populate('project', 'name key color statuses archivedAt')
    .populate('assignees', ASSIGNEE_FIELDS);

  const open = tasks.filter(
    (t) =>
      t.project && !t.project.archivedAt && t.project.findStatus(t.status)?.category !== 'canceled',
  );
  open.sort((a, b) => {
    const ad = a.dueDate?.getTime() ?? Infinity;
    const bd = b.dueDate?.getTime() ?? Infinity;
    return ad - bd || b.updatedAt - a.updatedAt;
  });

  res.json({
    tasks: open.map((t) => {
      const json = t.toJSON();
      json.project = {
        id: t.project.id,
        name: t.project.name,
        key: t.project.key,
        color: t.project.color,
      };
      return json;
    }),
  });
}
