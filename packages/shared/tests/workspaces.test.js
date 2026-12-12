// packages/shared/tests/workspaces.test.js
import { describe, expect, it } from 'vitest';
import {
  createWorkspaceSchema,
  fieldErrors,
  inviteMemberSchema,
  transferOwnershipSchema,
  updateMemberRoleSchema,
} from '../src/index.js';

describe('workspace schemas', () => {
  it('trims names and rejects empty ones', () => {
    expect(createWorkspaceSchema.parse({ name: '  Qup DA ' })).toEqual({ name: 'Qup DA' });
    expect(fieldErrors(createWorkspaceSchema.safeParse({ name: '  ' }).error).name).toBe(
      'Name is required',
    );
  });

  it('invites default to member and never allow owner', () => {
    expect(inviteMemberSchema.parse({ email: 'A@B.no' })).toEqual({
      email: 'a@b.no',
      role: 'member',
    });
    expect(inviteMemberSchema.safeParse({ email: 'a@b.no', role: 'owner' }).success).toBe(false);
    expect(updateMemberRoleSchema.safeParse({ role: 'owner' }).success).toBe(false);
  });

  it('checks user ids', () => {
    expect(transferOwnershipSchema.safeParse({ userId: '507f1f77bcf86cd799439011' }).success).toBe(
      true,
    );
    expect(transferOwnershipSchema.safeParse({ userId: 'nope' }).success).toBe(false);
  });
});
