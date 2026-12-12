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
