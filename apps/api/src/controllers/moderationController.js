// apps/api/src/controllers/moderationController.js
// Reporting comments and people, and blocking people.
import mongoose from 'mongoose';
import { Block } from '../models/Block.js';
import { Comment } from '../models/Comment.js';
import { Membership } from '../models/Membership.js';
import { Report } from '../models/Report.js';
import { User } from '../models/User.js';
import { sendReportEmail } from '../services/emailService.js';
import { AppError } from '../utils/AppError.js';

const REPORTS_PER_DAY = 20;

/** The reported comment or person, from the current workspace. */
async function findTarget(req) {
  const { targetType, targetId } = req.body;
  const workspace = req.workspace._id;

  if (targetType === 'comment') {
    const comment = await Comment.findOne({ _id: targetId, workspace }).populate('author', 'name');
    if (!comment) throw AppError.notFound('Comment not found', 'COMMENT_NOT_FOUND');
    return {
      targetUser: comment.author?._id ?? null,
      targetName: comment.author?.name ?? null,
      snapshot: comment.body,
    };
  }

  const membership = await Membership.findOne({ workspace, user: targetId }).populate('user', 'name');
  if (!membership?.user) throw AppError.notFound('Member not found', 'MEMBER_NOT_FOUND');
  return { targetUser: membership.user._id, targetName: membership.user.name, snapshot: null };
}

export async function report(req, res) {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const recent = await Report.countDocuments({ reporter: req.user._id, createdAt: { $gte: since } });
  if (recent >= REPORTS_PER_DAY) {
    throw new AppError(429, 'TOO_MANY_REPORTS', 'You have sent many reports today. Try again tomorrow.');
  }

  const target = await findTarget(req);
  if (target.targetUser?.equals(req.user._id)) {
    throw AppError.badRequest('You cannot report yourself', undefined, 'CANNOT_REPORT_SELF');
  }

  const created = await Report.create({
    reporter: req.user._id,
    workspace: req.workspace._id,
    targetType: req.body.targetType,
    targetId: req.body.targetId,
    targetUser: target.targetUser,
    reason: req.body.reason,
    details: req.body.details ?? '',
    snapshot: target.snapshot,
  });

  sendReportEmail({
    report: created,
    reporter: req.user,
    targetName: target.targetName,
    workspaceName: req.workspace.name,
  }).catch((err) => console.error('Report email failed:', err));

  res.status(201).json({ report: { id: created.id, status: created.status } });
}

export async function listBlocks(req, res) {
  const blocks = await Block.find({ blocker: req.user._id })
    .sort({ createdAt: -1 })
    .populate('blocked', 'name avatarUrl');
  res.json({
    blocks: blocks
      .filter((b) => b.blocked)
      .map((b) => ({
        id: b.blocked.id,
        name: b.blocked.name,
        avatarUrl: b.blocked.avatarUrl ?? null,
        blockedAt: b.createdAt,
      })),
  });
}

export async function block(req, res) {
  const { userId } = req.body;
  if (String(req.user._id) === userId.toLowerCase()) {
    throw AppError.badRequest('You cannot block yourself', undefined, 'CANNOT_BLOCK_SELF');
  }
  const target = await User.findOne({ _id: userId, deletedAt: null }).select('name avatarUrl');
  if (!target) throw AppError.notFound('User not found', 'USER_NOT_FOUND');

  await Block.updateOne(
    { blocker: req.user._id, blocked: target._id },
    { $setOnInsert: { blocker: req.user._id, blocked: target._id } },
    { upsert: true },
  );
  res.status(201).json({
    block: { id: target.id, name: target.name, avatarUrl: target.avatarUrl ?? null },
  });
}

export async function unblock(req, res) {
  const { userId } = req.params;
  if (mongoose.isValidObjectId(userId)) {
    await Block.deleteOne({ blocker: req.user._id, blocked: userId });
  }
  res.status(204).end();
}
