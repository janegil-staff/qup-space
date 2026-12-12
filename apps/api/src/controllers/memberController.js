// apps/api/src/controllers/memberController.js
import { WORKSPACE_ROLES } from '@qup-space/shared';
import mongoose from 'mongoose';
import { Membership } from '../models/Membership.js';
import { publishWorkspace } from '../realtime/publish.js';
import { removeUserFromWorkspace } from '../realtime/socket.js';
import { AppError } from '../utils/AppError.js';

function memberView(membership) {
  const u = membership.user;
  return {
    id: u._id.toString(),
    name: u.name,
    email: u.email,
    avatarUrl: u.avatarUrl ?? null,
    role: membership.role,
    joinedAt: membership.joinedAt,
  };
}

async function findTarget(req) {
  const { userId } = req.params;
  if (!mongoose.isValidObjectId(userId)) {
    throw AppError.notFound('Member not found', 'MEMBER_NOT_FOUND');
  }
  const target = await Membership.findOne({ workspace: req.workspace._id, user: userId }).populate(
    'user',
    'name email avatarUrl',
  );
  if (!target) throw AppError.notFound('Member not found', 'MEMBER_NOT_FOUND');
  return target;
}

const isOwner = (req) => req.membership.role === 'owner';
const isSelf = (req, target) => target.user._id.equals(req.user._id);

export async function list(req, res) {
  const memberships = await Membership.find({ workspace: req.workspace._id }).populate(
    'user',
    'name email avatarUrl',
  );
  const members = memberships
    .filter((m) => m.user)
    .map(memberView)
    .sort(
      (a, b) =>
        WORKSPACE_ROLES.indexOf(a.role) - WORKSPACE_ROLES.indexOf(b.role) ||
        a.name.localeCompare(b.name),
    );
  res.json({ members });
}

/** Admins manage members and guests; only the owner manages admins. */
export async function updateRole(req, res) {
  const target = await findTarget(req);
  const { role } = req.body;

  if (isSelf(req, target)) {
    throw AppError.badRequest(
      'You cannot change your own role',
      undefined,
      'CANNOT_CHANGE_OWN_ROLE',
    );
  }
  if (target.role === 'owner') {
    throw AppError.forbidden('Transfer ownership to change the owner', 'CANNOT_CHANGE_OWNER');
  }
  if ((role === 'admin' || target.role === 'admin') && !isOwner(req)) {
    throw AppError.forbidden('Only the owner can add or change admins', 'OWNER_ONLY');
  }

  target.role = role;
  await target.save();
  publishWorkspace(req, 'members:changed', { userId: target.user.id });
  res.json({ member: memberView(target) });
}

/** Remove a member, or leave the workspace when removing yourself. */
export async function remove(req, res) {
  const target = await findTarget(req);

  if (isSelf(req, target)) {
    if (target.role === 'owner') {
      throw AppError.badRequest(
        'Transfer ownership or delete the workspace before leaving',
        undefined,
        'OWNER_CANNOT_LEAVE',
      );
    }
  } else {
    if (req.membership.role !== 'owner' && req.membership.role !== 'admin') {
      throw AppError.forbidden('This needs the admin role or higher', 'INSUFFICIENT_ROLE');
    }
    if (target.role === 'owner') {
      throw AppError.forbidden('The owner cannot be removed', 'CANNOT_CHANGE_OWNER');
    }
    if (target.role === 'admin' && !isOwner(req)) {
      throw AppError.forbidden('Only the owner can remove admins', 'OWNER_ONLY');
    }
  }

  await target.deleteOne();
  await removeUserFromWorkspace(target.user._id, req.workspace._id);
  publishWorkspace(req, 'members:changed', { userId: target.user.id });
  res.status(204).end();
}
