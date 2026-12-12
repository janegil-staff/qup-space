// packages/shared/src/account.js
import { z } from 'zod';
import { emailSchema, nameSchema, passwordSchema } from './auth.js';

/** What a deleted account is shown as in comments and task history. */
export const DELETED_USER_NAME = 'Deleted user';

const currentPassword = z
  .string({ error: 'Enter your current password' })
  .min(1, { error: 'Enter your current password' });

export const updateProfileSchema = z.object({
  name: nameSchema,
});

export const changePasswordSchema = z
  .object({
    currentPassword,
    newPassword: passwordSchema,
  })
  .refine((v) => v.currentPassword !== v.newPassword, {
    path: ['newPassword'],
    error: 'Choose a password that is different from the current one',
  });

export const changeEmailSchema = z.object({
  email: emailSchema,
  password: currentPassword,
});

export const confirmEmailChangeSchema = z.object({
  token: z.string({ error: 'Token is required' }).trim().min(1, { error: 'Token is required' }),
});

export const deleteAccountSchema = z.object({
  password: currentPassword,
});
