// apps/api/src/controllers/meController.js
import { DEFAULT_NOTIFICATION_SETTINGS } from '@qup-space/shared';
import { PushDevice } from '../models/PushDevice.js';
import { isDemoUser } from '../services/demo.js';

function settingsOf(user) {
  const s = user.notificationSettings ?? {};
  return Object.fromEntries(
    Object.keys(DEFAULT_NOTIFICATION_SETTINGS).map((k) => [
      k,
      s[k] ?? DEFAULT_NOTIFICATION_SETTINGS[k],
    ]),
  );
}

/** Save this device's Expo push token. A token moves to the user who registers it last. */
export async function registerDevice(req, res) {
  // Many visitors share the demo user; their phones shouldn't get each other's pushes.
  if (isDemoUser(req.user)) return res.status(204).end();
  const { token, platform } = req.body;
  await PushDevice.findOneAndUpdate(
    { token },
    { $set: { user: req.user._id, platform, lastSeenAt: new Date() } },
    { upsert: true, setDefaultsOnInsert: true },
  );
  res.status(204).end();
}

/** Forget a device (on logout). Only removes your own tokens. */
export async function unregisterDevice(req, res) {
  await PushDevice.deleteOne({ token: req.body.token, user: req.user._id });
  res.status(204).end();
}

export async function getNotificationSettings(req, res) {
  res.json({ settings: settingsOf(req.user) });
}

export async function updateNotificationSettings(req, res) {
  for (const [key, value] of Object.entries(req.body)) {
    req.user.set(`notificationSettings.${key}`, value);
  }
  await req.user.save();
  res.json({ settings: settingsOf(req.user) });
}
