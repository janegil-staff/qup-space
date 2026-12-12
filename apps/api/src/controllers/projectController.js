// apps/api/src/controllers/projectController.js
import { PROJECT_COLORS } from '@qup-space/shared';
import { Project } from '../models/Project.js';
import { Task } from '../models/Task.js';
import {
  defaultStatuses,
  deleteProject,
  suggestKey,
  uniqueKey,
} from '../services/projectService.js';
import { publishWorkspace } from '../realtime/publish.js';
import { AppError } from '../utils/AppError.js';
import { randomToken } from '../utils/crypto.js';

/** { projectId: { total, done } } for top-level tasks. */
async function taskCountsByProject(workspaceId) {
  const rows = await Task.aggregate([
    { $match: { workspace: workspaceId, parent: null } },
    {
      $group: {
        _id: '$project',
        total: { $sum: 1 },
        done: { $sum: { $cond: [{ $ne: ['$completedAt', null] }, 1, 0] } },
      },
    },
  ]);
  return Object.fromEntries(rows.map((r) => [r._id.toString(), { total: r.total, done: r.done }]));
}

export async function list(req, res) {
  const archived = req.query.archived === 'true';
  const [projects, counts] = await Promise.all([
    Project.find({
      workspace: req.workspace._id,
      archivedAt: archived ? { $ne: null } : null,
    }).sort({
      createdAt: 1,
    }),
    taskCountsByProject(req.workspace._id),
  ]);
  res.json({
    projects: projects.map((p) => ({
      ...p.toJSON(),
      taskCount: counts[p.id] ?? { total: 0, done: 0 },
    })),
  });
}

export async function create(req, res) {
  const { name, description } = req.body;
  const workspaceId = req.workspace._id;

  let key;
  if (req.body.key) {
    if (await Project.exists({ workspace: workspaceId, key: req.body.key })) {
      throw AppError.conflict(
        `The key ${req.body.key} is already used in this workspace`,
        'KEY_TAKEN',
      );
    }
    key = req.body.key;
  } else {
    key = await uniqueKey(workspaceId, suggestKey(name));
  }

  const count = await Project.countDocuments({ workspace: workspaceId });
  const project = await Project.create({
    workspace: workspaceId,
    name,
    key,
    description,
    color: req.body.color ?? PROJECT_COLORS[count % PROJECT_COLORS.length],
    statuses: defaultStatuses(),
    createdBy: req.user._id,
  });

  const view = { ...project.toJSON(), taskCount: { total: 0, done: 0 } };
  publishWorkspace(req, 'project:created', { project: view });
  res.status(201).json({ project: view });
}

export async function get(req, res) {
  const rows = await Task.aggregate([
    { $match: { project: req.project._id, parent: null } },
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);
  const statusCounts = Object.fromEntries(rows.map((r) => [r._id, r.count]));
  res.json({ project: { ...req.project.toJSON(), statusCounts } });
}

export async function update(req, res) {
  const { name, description, color, archived } = req.body;
  const project = req.project;
  if (name !== undefined) project.name = name;
  if (description !== undefined) project.description = description;
  if (color !== undefined) project.color = color;
  if (archived !== undefined)
    project.archivedAt = archived ? (project.archivedAt ?? new Date()) : null;
  await project.save();
  publishWorkspace(req, 'project:updated', { project });
  res.json({ project });
}

function statusId(name, used) {
  const base =
    name
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 30) || 'status';
  let id = base;
  while (used.has(id))
    id = `${base}_${randomToken(3)
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '')}`;
  return id;
}

/** Replace the project's columns. Columns that still have tasks can't be removed. */
export async function updateStatuses(req, res) {
  const project = req.project;
  const used = new Set();
  const statuses = req.body.statuses.map((s) => {
    const id = s.id && !used.has(s.id) ? s.id : statusId(s.name, used);
    used.add(id);
    const existing = project.findStatus(id);
    return {
      id,
      name: s.name,
      category: s.category,
      color: s.color ?? existing?.color ?? '#64748b',
    };
  });

  const removed = project.statuses.map((s) => s.id).filter((id) => !used.has(id));
  if (removed.length) {
    const rows = await Task.aggregate([
      { $match: { project: project._id, status: { $in: removed } } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);
    if (rows.length) {
      throw new AppError(
        409,
        'STATUS_IN_USE',
        'Move the tasks out of a column before removing it',
        Object.fromEntries(rows.map((r) => [r._id, r.count])),
      );
    }
  }

  project.statuses = statuses;
  await project.save();

  // Keep completedAt in line with the (possibly changed) categories.
  const doneIds = statuses.filter((s) => s.category === 'done').map((s) => s.id);
  await Promise.all([
    Task.updateMany(
      { project: project._id, status: { $in: doneIds }, completedAt: null },
      { $set: { completedAt: new Date() } },
    ),
    Task.updateMany(
      { project: project._id, status: { $nin: doneIds }, completedAt: { $ne: null } },
      { $set: { completedAt: null } },
    ),
  ]);

  publishWorkspace(req, 'project:updated', { project });
  res.json({ project });
}

export async function remove(req, res) {
  await deleteProject(req.project);
  publishWorkspace(req, 'project:deleted', { id: req.project.id });
  res.status(204).end();
}
