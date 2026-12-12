// packages/shared/tests/notifications.test.js
import { describe, expect, it } from 'vitest';
import { notificationSettingsSchema, registerDeviceSchema } from '../src/index.js';

describe('notification schemas', () => {
  it('accepts Expo push tokens only', () => {
    expect(registerDeviceSchema.parse({ token: 'ExponentPushToken[abc123]' })).toEqual({
      token: 'ExponentPushToken[abc123]',
      platform: 'ios',
    });
    expect(
      registerDeviceSchema.safeParse({ token: 'ExpoPushToken[x]', platform: 'android' }).success,
    ).toBe(true);
    expect(registerDeviceSchema.safeParse({ token: 'fcm-token' }).success).toBe(false);
  });

  it('allows partial settings and rejects unknown keys', () => {
    expect(notificationSettingsSchema.parse({ dueToday: false })).toEqual({ dueToday: false });
    expect(notificationSettingsSchema.safeParse({ marketing: true }).success).toBe(false);
    expect(notificationSettingsSchema.safeParse({ assigned: 'yes' }).success).toBe(false);
  });
});

describe('comment and inbox schemas', async () => {
  const { commentSchema, markReadSchema, notificationQuerySchema } =
    await import('../src/index.js');

  it('trims comments and rejects empty ones', () => {
    expect(commentSchema.parse({ body: '  Looks good!  ' })).toEqual({ body: 'Looks good!' });
    expect(commentSchema.safeParse({ body: '   ' }).success).toBe(false);
  });

  it('needs ids or all to mark read', () => {
    expect(markReadSchema.safeParse({}).success).toBe(false);
    expect(markReadSchema.safeParse({ all: true }).success).toBe(true);
    expect(markReadSchema.safeParse({ ids: ['507f1f77bcf86cd799439011'] }).success).toBe(true);
  });

  it('defaults the page size', () => {
    expect(notificationQuerySchema.parse({}).limit).toBe(30);
    expect(notificationQuerySchema.safeParse({ limit: '500' }).success).toBe(false);
  });
});
