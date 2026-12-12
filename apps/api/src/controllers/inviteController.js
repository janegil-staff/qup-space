// apps/api/src/controllers/inviteController.js
import { INVITE_TTL_DAYS } from '@qup-space/shared';
import mongoose from 'mongoose';
import { Invite } from '../models/Invite.js';
import { Membership } from '../models/Membership.js';
import { User } from '../models/User.js';
import { sendInviteEmail } from '../services/emailService.js';
import { workspaceView } from '../services/workspaceService.js';
import { emitToWorkspace } from '../realtime/socket.js';
import { AppError } from '../utils/AppError.js';
import { randomToken, sha256 } from '../utils/crypto.js';

const DAY_MS = 24 * 60 * 60 * 1000;

function inviteStatus(invite) {
  if (invite.acceptedAt) return 'accepted';
  if (invite.revokedAt) return 'revoked';
  if (invite.expiresAt <= new Date()) return 'expired';
  return 'pending';
}

// ---------------------------------------------------------------- workspace admins

export async function list(req, res) {
  const invites = await Invite.find({ workspace: req.workspace._id, ...Invite.pendingFilter() })
    .populate('invitedBy', 'name email')
    .sort({ createdAt: -1 });
  res.json({ invites });
}

export async function create(req, res) {
  const { email, role } = req.body;

  if (role === 'admin' && req.membership.role !== 'owner') {
    throw AppError.forbidden('Only the owner can invite admins', 'OWNER_ONLY');
  }

  const existingUser = await User.findOne({ email });
  if (
    existingUser &&
    (await Membership.exists({ workspace: req.workspace._id, user: existingUser._id }))
  ) {
    throw AppError.conflict(`${email} is already a member`, 'ALREADY_MEMBER');
  }

  // A new invite replaces any pending one for the same email.
  await Invite.updateMany(
    { workspace: req.workspace._id, email, ...Invite.pendingFilter() },
    { $set: { revokedAt: new Date() } },
  );

  const token = randomToken();
  const invite = await Invite.create({
    workspace: req.workspace._id,
    email,
    role,
    tokenHash: sha256(token),
    invitedBy: req.user._id,
    expiresAt: new Date(Date.now() + INVITE_TTL_DAYS * DAY_MS),
  });

  await sendInviteEmail({ email, role, workspace: req.workspace, inviter: req.user, token });
  res.status(201).json({ invite });
}

export async function revoke(req, res) {
  const { inviteId } = req.params;
  const invite = mongoose.isValidObjectId(inviteId)
    ? await Invite.findOne({
        _id: inviteId,
        workspace: req.workspace._id,
        ...Invite.pendingFilter(),
      })
    : null;
  if (!invite) throw AppError.notFound('Invite not found', 'INVITE_NOT_FOUND');

  invite.revokedAt = new Date();
  await invite.save();
  res.status(204).end();
}

// ---------------------------------------------------------------- invitees

/** Public: what the invite page shows before the user logs in or signs up. */
export async function preview(req, res) {
  const invite = await Invite.findOne({ tokenHash: sha256(req.params.token) })
    .populate('workspace', 'name color')
    .populate('invitedBy', 'name');
  if (!invite || !invite.workspace) throw AppError.notFound('Invite not found', 'INVITE_NOT_FOUND');

  res.json({
    invite: {
      email: invite.email,
      role: invite.role,
      status: inviteStatus(invite),
      expiresAt: invite.expiresAt,
      workspace: {
        id: invite.workspace._id.toString(),
        name: invite.workspace.name,
        color: invite.workspace.color,
      },
      invitedBy: { name: invite.invitedBy?.name ?? 'Someone' },
    },
  });
}

export async function accept(req, res) {
  const invite = await Invite.findOne({ tokenHash: sha256(req.body.token) }).populate('workspace');
  if (!invite || !invite.workspace) throw AppError.notFound('Invite not found', 'INVITE_NOT_FOUND');

  const status = inviteStatus(invite);
  if (status === 'accepted')
    throw new AppError(410, 'INVITE_USED', 'This invite has already been used');
  if (status !== 'pending') throw new AppError(410, 'INVITE_EXPIRED', 'This invite has expired');

  if (invite.email !== req.user.email) {
    throw AppError.forbidden(
      `This invite was sent to ${invite.email}. Log in with that email to accept it.`,
      'INVITE_EMAIL_MISMATCH',
    );
  }

  let membership = await Membership.findOne({
    workspace: invite.workspace._id,
    user: req.user._id,
  });
  if (!membership) {
    membership = await Membership.create({
      workspace: invite.workspace._id,
      user: req.user._id,
      role: invite.role,
    });
  }

  invite.acceptedAt = new Date();
  await invite.save();
  emitToWorkspace(invite.workspace._id, 'members:changed', { userId: req.user.id });

  // The token came by email, so the user owns this address.
  if (!req.user.emailVerifiedAt) {
    req.user.emailVerifiedAt = new Date();
    await req.user.save();
  }

  res.json({ workspace: workspaceView(invite.workspace, membership.role) });
}
