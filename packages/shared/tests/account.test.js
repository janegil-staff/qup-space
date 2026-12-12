// packages/shared/tests/account.test.js
import { describe, expect, it } from 'vitest';
import {
  changeEmailSchema,
  changePasswordSchema,
  deleteAccountSchema,
  fieldErrors,
  updateProfileSchema,
} from '../src/index.js';

describe('account schemas', () => {
  it('trims the profile name', () => {
    expect(updateProfileSchema.parse({ name: '  Kari  ' })).toEqual({ name: 'Kari' });
    expect(updateProfileSchema.safeParse({ name: '   ' }).success).toBe(false);
  });

  it('needs a new password that differs from the current one', () => {
    const same = changePasswordSchema.safeParse({
      currentPassword: 'secret123',
      newPassword: 'secret123',
    });
    expect(same.success).toBe(false);
    expect(fieldErrors(same.error)).toHaveProperty('newPassword');

    const weak = changePasswordSchema.safeParse({ currentPassword: 'x', newPassword: 'short' });
    expect(fieldErrors(weak.error)).toHaveProperty('newPassword');

    expect(
      changePasswordSchema.safeParse({ currentPassword: 'secret123', newPassword: 'better456' })
        .success,
    ).toBe(true);
  });

  it('normalises the new email and needs the password', () => {
    expect(changeEmailSchema.parse({ email: ' Kari@Example.COM ', password: 'x' })).toEqual({
      email: 'kari@example.com',
      password: 'x',
    });
    expect(
      fieldErrors(changeEmailSchema.safeParse({ email: 'kari@example.com' }).error),
    ).toHaveProperty('password');
  });

  it('needs the password to delete the account', () => {
    expect(deleteAccountSchema.safeParse({}).success).toBe(false);
    expect(deleteAccountSchema.safeParse({ password: 'secret123' }).success).toBe(true);
  });
});
