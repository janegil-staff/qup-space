// apps/api/src/middleware/loadResources.js
import mongoose from 'mongoose';
import { Project } from '../models/Project.js';
import { Task } from '../models/Task.js';
import { AppError } from '../utils/AppError.js';

/** Loads `:projectId` from the current workspace into `req.project`. Use after requireWorkspace. */
export async function loadProject(req, _res, next) {
  const { projectId } = req.params;
  const project = mongoose.isValidObjectId(projectId)
    ? await Project.findOne({ _id: projectId, workspace: req.workspace._id })
    : null;
  if (!project) throw AppError.notFound('Project not found', 'PROJECT_NOT_FOUND');
  req.project = project;
  next();
}

/** Loads `:taskId` (and its project) from the current workspace into `req.task` / `req.project`. */
export async function loadTask(req, _res, next) {
  const { taskId } = req.params;
  const task = mongoose.isValidObjectId(taskId)
    ? await Task.findOne({ _id: taskId, workspace: req.workspace._id })
    : null;
  if (!task) throw AppError.notFound('Task not found', 'TASK_NOT_FOUND');

  const project = await Project.findById(task.project);
  if (!project) throw AppError.notFound('Task not found', 'TASK_NOT_FOUND');

  req.task = task;
  req.project = project;
  next();
}
