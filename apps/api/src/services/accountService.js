// apps/api/src/services/accountService.js
// Deleting an account and exporting a user's data.
import { DELETED_USER_NAME } from '@qup-space/shared';
import { Activity } from '../models/Activity.js';
import { Block } from '../models/Block.js';
import { Comment } from '../models/Comment.js';
import { Invite } from '../models/Invite.js';
import { Membership } from '../models/Membership.js';
import { Notification } from '../models/Notification.js';
import { PushDevice } from '../models/PushDevice.js';
import { RefreshToken } from '../models/RefreshToken.js';
import { Task } from '../models/Task.js';
import { Workspace } from '../models/Workspace.js';
import { disconnectUser, emitToWorkspace, removeUserFromWorkspace } from '../realtime/socket.js';
import { randomToken } from '../utils/crypto.js';
import { sendAccountDeletedEmail } from './emailService.js';
import { deleteWorkspace } from './workspaceService.js';

/** Who takes over a workspace when its owner leaves: the longest-serving admin, then member. */
async function nextOwner(workspaceId, userId) {
  for (const role of ['admin', 'member']) {
    const membership = await Membership.findOne({
      workspace: workspaceId,
      user: { $ne: userId },
      role,
    })
      .sort({ joinedAt: 1, _id: 1 })
      .populate('user', 'name');
    if (membership) return membership;
  }
  return null;
}

/**
 * What happens to each workspace the user owns if they delete their account.
 * Returns `[{ workspace: { id, name }, action: 'transfer' | 'delete', newOwner?: { id, name } }]`.
 * Workspaces with only guests left are deleted: a guest can't run a workspace.
 */
export async function ownedWorkspacePlan(userId) {
  const owned = await Workspace.find({ owner: userId }).sort({ createdAt: 1 });
  return Promise.all(
    owned.map(async (ws) => {
      const next = await nextOwner(ws._id, userId);
      return next
        ? {
            workspace: { id: ws.id, name: ws.name },
            action: 'transfer',
            newOwner: { id: next.user.id, name: next.user.name },
            membershipId: next._id,
          }
        : { workspace: { id: ws.id, name: ws.name }, action: 'delete' };
    }),
  );
}

/** Public version of the plan (no internal ids). */
export function planView(plan) {
  return plan.map(({ membershipId: _m, ...rest }) => rest);
}

/**
 * Delete an account. The user document stays as an anonymous "Deleted user" so comments
 * and history keep pointing at something, but every personal detail is removed.
 */
export async function deleteAccount(user, { exceptSocketId = null } = {}) {
  const userId = user._id;
  const contact = { name: user.name, email: user.email };

  // 1. Workspaces they own: hand over or delete.
  for (const item of await ownedWorkspacePlan(userId)) {
    const workspace = await Workspace.findById(item.workspace.id);
    if (!workspace) continue;
    if (item.action === 'transfer') {
      await Membership.updateOne({ _id: item.membershipId }, { $set: { role: 'owner' } });
      workspace.owner = item.newOwner.id;
      await workspace.save();
    } else {
      await deleteWorkspace(workspace);
      emitToWorkspace(workspace.id, 'workspace:deleted', { id: workspace.id });
    }
  }

  // 2. Leave every remaining workspace.
  const memberships = await Membership.find({ user: userId });
  await Membership.deleteMany({ user: userId });
  for (const m of memberships) {
    await removeUserFromWorkspace(userId, m.workspace);
    emitToWorkspace(m.workspace, 'members:changed', { userId: String(userId) });
  }

  // 3. Unassign their tasks, drop invites, sessions, devices and their inbox.
  await Promise.all([
    Task.updateMany({ assignees: userId }, { $pull: { assignees: userId } }),
    Invite.deleteMany({ acceptedAt: null, $or: [{ invitedBy: userId }, { email: user.email }] }),
    Notification.deleteMany({ user: userId }),
    PushDevice.deleteMany({ user: userId }),
    RefreshToken.deleteMany({ user: userId }),
    Block.deleteMany({ $or: [{ blocker: userId }, { blocked: userId }] }),
    // Task history stores assignee names; replace theirs. The raw collection is used because
    // `data` is a free-form field that Mongoose won't cast array filters for.
    Activity.collection.updateMany(
      { 'data.added.id': String(userId) },
      { $set: { 'data.added.$[me].name': DELETED_USER_NAME } },
      { arrayFilters: [{ 'me.id': String(userId) }] },
    ),
    Activity.collection.updateMany(
      { 'data.removed.id': String(userId) },
      { $set: { 'data.removed.$[me].name': DELETED_USER_NAME } },
      { arrayFilters: [{ 'me.id': String(userId) }] },
    ),
  ]);

  // 4. Anonymise the user. The random password and fake address mean nobody can log in.
  user.name = DELETED_USER_NAME;
  user.email = `deleted-${userId}@deleted.invalid`;
  user.avatarUrl = null;
  user.pendingEmail = null;
  user.emailVerifiedAt = null;
  user.lastLoginAt = null;
  user.emailVerificationTokenHash = undefined;
  user.emailVerificationExpires = undefined;
  user.passwordResetTokenHash = undefined;
  user.passwordResetExpires = undefined;
  user.emailChangeTokenHash = undefined;
  user.emailChangeExpires = undefined;
  user.notificationSettings = {
    assigned: false,
    statusChanged: false,
    dueToday: false,
    comments: false,
  };
  await user.setPassword(randomToken(32));
  user.deletedAt = new Date();
  user.invalidateAccessTokens();
  await user.save();

  // The device that asked handles its own logout; every other one is told now.
  await disconnectUser(userId, 'account:deleted', exceptSocketId);
  await sendAccountDeletedEmail(contact);
}

/** Everything we store about a user, as plain JSON (GDPR data portability). */
export async function exportAccount(user) {
  const userId = user._id;
  const [memberships, created, assigned, comments, devices, notifications] = await Promise.all([
    Membership.find({ user: userId }).populate('workspace', 'name').lean(),
    Task.find({ createdBy: userId }).populate('project', 'name statuses').lean(),
    Task.find({ assignees: userId }).populate('project', 'name statuses').lean(),
    Comment.find({ author: userId }).populate('task', 'key title').sort({ createdAt: 1 }).lean(),
    PushDevice.find({ user: userId }).lean(),
    Notification.countDocuments({ user: userId }),
  ]);

  const task = (t) => ({
    key: t.key,
    title: t.title,
    description: t.description,
    project: t.project?.name ?? null,
    status: t.project?.statuses?.find((s) => s.id === t.status)?.name ?? t.status,
    priority: t.priority,
    dueDate: t.dueDate,
    labels: t.labels ?? [],
    createdAt: t.createdAt,
    completedAt: t.completedAt,
  });

  return {
    exportedAt: new Date().toISOString(),
    format: 'qup-space-account-export/1',
    account: {
      id: user.id,
      name: user.name,
      email: user.email,
      emailVerified: Boolean(user.emailVerifiedAt),
      pendingEmail: user.pendingEmail,
      createdAt: user.createdAt,
      lastLoginAt: user.lastLoginAt,
      notificationSettings: user.toJSON().notificationSettings,
    },
    workspaces: memberships
      .filter((m) => m.workspace)
      .map((m) => ({ name: m.workspace.name, role: m.role, joinedAt: m.joinedAt })),
    tasksCreated: created.map(task),
    tasksAssigned: assigned.map(task),
    comments: comments.map((c) => ({
      task: c.task ? `${c.task.key} ${c.task.title}` : null,
      body: c.body,
      createdAt: c.createdAt,
      editedAt: c.editedAt ?? null,
    })),
    devices: devices.map((d) => ({
      platform: d.platform,
      registeredAt: d.createdAt,
      lastSeenAt: d.lastSeenAt,
    })),
    inboxNotifications: notifications,
  };
}
