// packages/shared/src/notifications.js
import { z } from 'zod';

/** Kinds of push notification a user can turn on or off. */
export const NOTIFICATION_KINDS = Object.freeze({
  assigned: 'When someone assigns a task to me',
  statusChanged: 'When a task I am assigned to changes column',
  dueToday: 'A morning reminder for tasks due today',
  comments: 'When someone comments on a task I am on',
  mentions: 'When someone @mentions me in a comment',
});

export const DEFAULT_NOTIFICATION_SETTINGS = Object.freeze({
  assigned: true,
  statusChanged: true,
  dueToday: true,
  comments: true,
  mentions: true,
});

export const notificationSettingsSchema = z
  .object({
    assigned: z.boolean().optional(),
    statusChanged: z.boolean().optional(),
    dueToday: z.boolean().optional(),
    comments: z.boolean().optional(),
    mentions: z.boolean().optional(),
  })
  .strict();

export const registerDeviceSchema = z.object({
  token: z
    .string({ error: 'Token is required' })
    .regex(/^Expo(nent)?PushToken\[.+\]$/, { error: 'Not an Expo push token' }),
  platform: z.enum(['ios', 'android', 'web']).optional().default('ios'),
});

export const unregisterDeviceSchema = z.object({
  token: z.string({ error: 'Token is required' }).min(1, { error: 'Token is required' }),
});
