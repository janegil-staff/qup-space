// apps/api/src/controllers/commentController.js
import { hasRole } from '@qup-space/shared';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { Comment } from '../models/Comment.js';
import { emitToProject, emitToWorkspace } from '../realtime/socket.js';
import { notifyCommented } from '../services/push/taskNotifications.js';
import { AppError } from '../utils/AppError.js';

const AUTHOR_FIELDS = 'name avatarUrl';
const origin = (req) => req.get('x-socket-id') || undefined;

function broadcast(req, event, payload, projectId) {
  emitToProject(String(projectId), event, payload, origin(req));
  emitToWorkspace(
    String(req.workspace._id),
    'tasks:changed',
    { projectId: String(projectId) },
    origin(req),
  );
}

export async function list(req, res) {
  const comments = await Comment.find({ task: req.task._id })
    .sort({ createdAt: 1, _id: 1 })
    .populate('author', AUTHOR_FIELDS);
  res.json({ comments });
}

export async function create(req, res) {
  const task = req.task;
  const comment = await Comment.create({
    workspace: task.workspace,
    project: task.project,
    task: task._id,
    author: req.user._id,
    body: req.body.body,
  });
  await comment.populate('author', AUTHOR_FIELDS);
  const view = comment.toJSON();
  broadcast(req, 'comment:created', { comment: view, taskId: task.id }, task.project);

  // Everyone involved: assignees, the creator and earlier commenters.
  const earlier = await Comment.distinct('author', { task: task._id });
  const participantIds = [...task.assignees, task.createdBy, ...earlier].map(String);
  const send = () =>
    notifyCommented({
      actor: req.user,
      task,
      comment,
      participantIds,
      workspaceId: req.workspace._id,
    });
  if (env.isTest) await send();
  else send().catch(() => {});

  res.status(201).json({ comment: view });
}

async function findComment(req) {
  const { commentId } = req.params;
  const comment = mongoose.isValidObjectId(commentId)
    ? await Comment.findOne({ _id: commentId, workspace: req.workspace._id })
    : null;
  if (!comment) throw AppError.notFound('Comment not found', 'COMMENT_NOT_FOUND');
  return comment;
}

export async function update(req, res) {
  const comment = await findComment(req);
  if (!comment.author.equals(req.user._id)) {
    throw AppError.forbidden('You can only edit your own comments', 'NOT_AUTHOR');
  }
  comment.body = req.body.body;
  comment.editedAt = new Date();
  await comment.save();
  await comment.populate('author', AUTHOR_FIELDS);
  const view = comment.toJSON();
  emitToProject(
    String(comment.project),
    'comment:updated',
    { comment: view, taskId: String(comment.task) },
    origin(req),
  );
  res.json({ comment: view });
}

/** Authors can delete their own comments; admins can delete any. */
export async function remove(req, res) {
  const comment = await findComment(req);
  if (!comment.author.equals(req.user._id) && !hasRole(req.membership.role, 'admin')) {
    throw AppError.forbidden('You can only delete your own comments', 'NOT_AUTHOR');
  }
  await comment.deleteOne();
  broadcast(
    req,
    'comment:deleted',
    { id: comment.id, taskId: String(comment.task) },
    comment.project,
  );
  res.status(204).end();
}
