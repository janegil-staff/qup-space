// apps/api/src/services/push/notify.js
import { env } from '../../config/env.js';
import { PushDevice } from '../../models/PushDevice.js';
import { User } from '../../models/User.js';
import { sendExpoPush } from './expoClient.js';

/** Messages "sent" while NODE_ENV=test, for assertions. */
export const sentPushes = [];

/**
 * Push a notification to users who have `setting` turned on.
 * Never throws: a failed push must not fail the request that caused it.
 *
 * @param {string[]} userIds
 * @param {{ title: string, body: string, data?: object }} message
 * @param {{ setting: 'assigned' | 'statusChanged' | 'dueToday', exclude?: string }} options
 */
export async function notifyUsers(userIds, message, { setting, exclude } = {}) {
  try {
    const ids = [...new Set(userIds.map(String))].filter((id) => id !== String(exclude ?? ''));
    if (!ids.length || !env.PUSH_ENABLED) return 0;

    const users = await User.find({ _id: { $in: ids } }).select('notificationSettings');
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
    if (!env.isTest) console.error('Push failed:', err.message);
    return 0;
  }
}
