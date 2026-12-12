// apps/api/src/controllers/notificationController.js
import { Notification } from '../models/Notification.js';

/** Inbox for the current user, newest first. `?before=<createdAt>` pages back. */
export async function list(req, res) {
  const { workspaceId, unread, before, limit } = req.validatedQuery;
  const filter = { user: req.user._id };
  if (workspaceId) filter.workspace = workspaceId;
  if (unread === 'true') filter.readAt = null;
  if (before) filter.createdAt = { $lt: new Date(before) };

  const [notifications, unreadCount] = await Promise.all([
    Notification.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .limit(limit)
      .populate('actor', 'name avatarUrl'),
    Notification.countDocuments({
      user: req.user._id,
      readAt: null,
      ...(workspaceId && { workspace: workspaceId }),
    }),
  ]);
  res.json({ notifications, unreadCount });
}

/** Mark some ({ ids }) or all ({ all: true, workspaceId? }) as read. */
export async function markRead(req, res) {
  const { ids, all, workspaceId } = req.body;
  const filter = { user: req.user._id, readAt: null };
  if (!all) filter._id = { $in: ids };
  if (workspaceId) filter.workspace = workspaceId;
  const result = await Notification.updateMany(filter, { $set: { readAt: new Date() } });
  res.json({ updated: result.modifiedCount });
}
