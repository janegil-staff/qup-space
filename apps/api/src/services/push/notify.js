// apps/api/src/services/push/notify.js
import { env } from '../../config/env.js';
import { Notification } from '../../models/Notification.js';
import { PushDevice } from '../../models/PushDevice.js';
import { User } from '../../models/User.js';
import { emitToUser } from '../../realtime/socket.js';
import { sendExpoPush } from './expoClient.js';

/** Messages "sent" while NODE_ENV=test, for assertions. */
export const sentPushes = [];

/**
 * Notify users: an inbox entry for each (shown live over Socket.IO), plus a push
 * to their phones if they have `setting` turned on.
 * Never throws: a failed notification must not fail the request that caused it.
 *
 * @param {string[]} userIds
 * @param {{ title: string, body: string, data?: object }} message
 * @param {{ setting: 'assigned' | 'statusChanged' | 'dueToday' | 'comments' | 'mentions', exclude?: string, actorId?: string }} options
 * @returns number of pushes sent
 */
export async function notifyUsers(userIds, message, { setting, exclude, actorId } = {}) {
  try {
    const ids = [...new Set(userIds.map(String))].filter((id) => id !== String(exclude ?? ''));
    if (!ids.length) return 0;
    const users = await User.find({ _id: { $in: ids } }).select('notificationSettings');
    if (!users.length) return 0;

    // 1. Inbox
    const workspaceId = message.data?.workspaceId;
    if (workspaceId) {
      const docs = await Notification.insertMany(
        users.map((u) => ({
          user: u._id,
          workspace: workspaceId,
          actor: actorId ?? null,
          type: setting,
          title: message.title,
          body: message.body,
          data: message.data ?? {},
        })),
      );
      docs.forEach((doc) =>
        emitToUser(doc.user, 'notification:new', { notification: doc.toJSON() }),
      );
    }

    // 2. Push
    if (!env.PUSH_ENABLED) return 0;
    const wanted = users
      .filter((u) => u.notificationSettings?.[setting] !== false)
      .map((u) => u._id);
    if (!wanted.length) return 0;
    const devices = await PushDevice.find({ user: { $in: wanted } }).select('token user');
    if (!devices.length) return 0;

    const messages = devices.map((d) => ({
      to: d.token,
      title: message.title,
      body: message.body,
      data: message.data ?? {},
      sound: 'default',
      priority: 'high',
      channelId: 'default',
    }));

    if (env.isTest) {
      sentPushes.push(...messages.map((m, i) => ({ ...m, userId: devices[i].user.toString() })));
      return messages.length;
    }

    const { sent, invalidTokens } = await sendExpoPush(messages, {
      accessToken: env.EXPO_ACCESS_TOKEN || undefined,
    });
    if (invalidTokens.length) await PushDevice.deleteMany({ token: { $in: invalidTokens } });
    return sent;
  } catch (err) {
    if (!env.isTest) console.error('Notify failed:', err.message);
    return 0;
  }
}
