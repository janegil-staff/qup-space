// packages/shared/src/workspaces.js
import { z } from 'zod';
import { emailSchema } from './auth.js';

/** Roles that can be given by invite or role change (owner only via transfer). */
export const ASSIGNABLE_ROLES = Object.freeze(['admin', 'member', 'guest']);

export const INVITE_TTL_DAYS = 7;

export const workspaceNameSchema = z
  .string({ error: 'Name is required' })
  .trim()
  .min(1, { error: 'Name is required' })
  .max(60, { error: 'Name must be at most 60 characters' });

const roleSchema = z.enum(ASSIGNABLE_ROLES, { error: 'Role must be admin, member or guest' });

export const createWorkspaceSchema = z.object({
  name: workspaceNameSchema,
});

export const updateWorkspaceSchema = z.object({
  name: workspaceNameSchema.optional(),
});

export const inviteMemberSchema = z.object({
  email: emailSchema,
  role: roleSchema.default('member'),
});

export const updateMemberRoleSchema = z.object({
  role: roleSchema,
});

export const transferOwnershipSchema = z.object({
  userId: z
    .string({ error: 'userId is required' })
    .regex(/^[a-f0-9]{24}$/i, { error: 'Invalid user id' }),
});

export const acceptInviteSchema = z.object({
  token: z.string({ error: 'Token is required' }).trim().min(1, { error: 'Token is required' }),
});
