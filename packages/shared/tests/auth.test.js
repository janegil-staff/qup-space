// packages/shared/tests/auth.test.js
import { describe, expect, it } from 'vitest';
import {
  fieldErrors,
  hasRole,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from '../src/index.js';

describe('registerSchema', () => {
  it('accepts valid input and normalises email', () => {
    const data = registerSchema.parse({
      name: '  Jan Egil ',
      email: '  Jan@Example.COM ',
      password: 'secret123',
    });
    expect(data).toEqual({ name: 'Jan Egil', email: 'jan@example.com', password: 'secret123' });
  });

  it('rejects weak passwords and bad emails with field messages', () => {
    const result = registerSchema.safeParse({ name: '', email: 'nope', password: 'short' });
    expect(result.success).toBe(false);
    const errors = fieldErrors(result.error);
    expect(errors.name).toBe('Name is required');
    expect(errors.email).toBe('Enter a valid email address');
    expect(errors.password).toMatch(/at least 8/);
  });

  it('requires a letter and a number', () => {
    expect(
      registerSchema.safeParse({ name: 'A', email: 'a@b.no', password: '12345678' }).success,
    ).toBe(false);
    expect(
      registerSchema.safeParse({ name: 'A', email: 'a@b.no', password: 'abcdefgh' }).success,
    ).toBe(false);
  });

  it('reports missing fields', () => {
    const errors = fieldErrors(registerSchema.safeParse({}).error);
    expect(errors).toMatchObject({
      name: 'Name is required',
      email: 'Email is required',
      password: 'Password is required',
    });
  });
});

describe('loginSchema', () => {
  it('does not apply password strength rules', () => {
    expect(loginSchema.safeParse({ email: 'a@b.no', password: 'x' }).success).toBe(true);
  });
});

describe('resetPasswordSchema', () => {
  it('needs a token', () => {
    const errors = fieldErrors(resetPasswordSchema.safeParse({ password: 'secret123' }).error);
    expect(errors.token).toBe('Token is required');
  });
});

describe('hasRole', () => {
  it('compares roles by access level', () => {
    expect(hasRole('owner', 'admin')).toBe(true);
    expect(hasRole('admin', 'admin')).toBe(true);
    expect(hasRole('member', 'admin')).toBe(false);
    expect(hasRole('nobody', 'guest')).toBe(false);
  });
});
