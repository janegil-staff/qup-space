// apps/api/src/controllers/commentController.js
import { hasRole, mentionIds, mentionsToText } from '@qup-space/shared';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { Comment } from '../models/Comment.js';
import { Membership } from '../models/Membership.js';
import { Task } from '../models/Task.js';
import { emitToProject, emitToWorkspace } from '../realtime/socket.js';
import { notifyCommented, notifyMentioned } from '../services/push/taskNotifications.js';
import { blockedIdsFor, blockersOf } from '../services/blockService.js';
import { AppError } from '../utils/AppError.js';

const AUTHOR_FIELDS = 'name avatarUrl';
const POPULATE = [
  { path: 'author', select: AUTHOR_FIELDS },
  { path: 'mentions', select: 'name' },
];

/** A comment as the apps get it: author, and mentions as { id, name } so they can show names. */
function view(comment) {
  const json = comment.toJSON();
  json.mentions = (comment.mentions ?? [])
    .filter((u) => u?.name)
    .map((u) => ({ id: String(u._id), name: u.name }));
  return json;
}

/** The people mentioned in `body` who are members of the workspace (others are ignored). */
async function resolveMentions(workspaceId, body) {
  const ids = mentionIds(body);
  if (!ids.length) return [];
  const memberships = await Membership.find({ workspace: workspaceId, user: { $in: ids } })
    .populate('user', 'name')
    .lean();
  const byId = new Map(memberships.filter((m) => m.user).map((m) => [String(m.user._id), m.user]));
  return ids.filter((id) => byId.has(id)).map((id) => byId.get(id));
}

/** The comment as plain text, mentions written as "@Name", for previews and pushes. */
function plainText(body, people) {
  const names = new Map(people.map((u) => [String(u._id), u.name]));
  return mentionsToText(body, (id) => names.get(id) ?? null);
}

/** Run notifications without delaying the response (tests wait so they can check them). */
async function later(send) {
  if (env.isTest) await send();
  else send().catch(() => {});
}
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
  // Comments from people you blocked are hidden.
  const hidden = await blockedIdsFor(req.user._id);
  const comments = await Comment.find({
    task: req.task._id,
    ...(hidden.length ? { author: { $nin: hidden } } : {}),
  })
    .sort({ createdAt: 1, _id: 1 })
    .populate(POPULATE);
  res.json({ comments: comments.map(view) });
}

export async function create(req, res) {
  const task = req.task;
  const mentioned = await resolveMentions(req.workspace._id, req.body.body);
  const earlier = await Comment.distinct('author', { task: task._id });
  const comment = await Comment.create({
    workspace: task.workspace,
    project: task.project,
    task: task._id,
    author: req.user._id,
    body: req.body.body,
    mentions: mentioned.map((u) => u._id),
  });
  await comment.populate(POPULATE);
  const json = view(comment);
  broadcast(req, 'comment:created', { comment: json, taskId: task.id }, task.project);

  // Mentioned people get "mentioned you"; everyone else involved (assignees, the creator and
  // earlier commenters) gets the usual "commented on". Nobody gets both.
  const text = plainText(comment.body, mentioned);
  const mentionedIds = mentioned.map((u) => String(u._id));
  const participantIds = [...task.assignees, task.createdBy, ...earlier]
    .map(String)
    .filter((id) => !mentionedIds.includes(id));
  // People who blocked the author don't hear about their comments.
  const blockers = new Set((await blockersOf(req.user._id)).map(String));
  const allowed = (id) => !blockers.has(String(id));
  const toMention = mentionedIds.filter(allowed);
  const toNotify = participantIds.filter(allowed);
  const actor = req.user;
  const workspaceId = req.workspace._id;
  await later(() =>
    Promise.all([
      notifyMentioned({ actor, task, text, mentionedIds: toMention, workspaceId }),
      notifyCommented({ actor, task, text, participantIds: toNotify, workspaceId }),
    ]),
  );

  res.status(201).json({ comment: json });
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
  const before = new Set((comment.mentions ?? []).map(String));
  const mentioned = await resolveMentions(req.workspace._id, req.body.body);
  comment.body = req.body.body;
  comment.mentions = mentioned.map((u) => u._id);
  comment.editedAt = new Date();
  await comment.save();
  await comment.populate(POPULATE);
  const json = view(comment);
  emitToProject(
    String(comment.project),
    'comment:updated',
    { comment: json, taskId: String(comment.task) },
    origin(req),
  );

  // Only people added by this edit hear about it.
  const blockers = new Set((await blockersOf(req.user._id)).map(String));
  const added = mentioned
    .map((u) => String(u._id))
    .filter((id) => !before.has(id) && !blockers.has(id));
  if (added.length) {
    const task = await Task.findById(comment.task);
    if (task) {
      await later(() =>
        notifyMentioned({
          actor: req.user,
          task,
          text: plainText(comment.body, mentioned),
          mentionedIds: added,
          workspaceId: req.workspace._id,
        }),
      );
    }
  }
  res.json({ comment: json });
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
