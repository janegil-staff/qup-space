// apps/api/tests/demo-unit.test.js
import { describe, expect, it } from 'vitest';
import { DEMO_EMAIL, demoResetDue, isDemoUser, seedPassword } from '../src/services/demo.js';

const at = (iso) => new Date(iso);

describe('demoResetDue (reset hour 2 UTC)', () => {
  it('is due when there is no demo yet', () => {
    expect(demoResetDue(at('2026-12-14T12:00:00Z'), null, 2)).toBe(true);
  });

  it('is not due when the demo was built after today’s reset time', () => {
    expect(demoResetDue(at('2026-12-14T12:00:00Z'), at('2026-12-14T02:05:00Z'), 2)).toBe(false);
  });

  it('is due once the reset hour has passed since the last build', () => {
    expect(demoResetDue(at('2026-12-14T02:10:00Z'), at('2026-12-13T02:05:00Z'), 2)).toBe(true);
  });

  it('waits for the reset hour: built yesterday evening, now before 02:00', () => {
    expect(demoResetDue(at('2026-12-14T01:30:00Z'), at('2026-12-13T20:00:00Z'), 2)).toBe(false);
  });

  it('catches up after downtime: built two days ago, now before 02:00', () => {
    expect(demoResetDue(at('2026-12-14T01:30:00Z'), at('2026-12-12T03:00:00Z'), 2)).toBe(true);
  });
});

describe('isDemoUser', () => {
  const on = { DEMO_ENABLED: true };
  it('is the demo email while the demo is on', () => {
    expect(isDemoUser({ email: DEMO_EMAIL }, on)).toBe(true);
    expect(isDemoUser({ email: 'kari@example.com' }, on)).toBe(false);
    expect(isDemoUser(null, on)).toBe(false);
  });

  it('is never true while the demo is off, so local testing is unrestricted', () => {
    expect(isDemoUser({ email: DEMO_EMAIL }, { DEMO_ENABLED: false })).toBe(false);
  });
});

describe('seedPassword', () => {
  it('uses SEED_PASSWORD when set', () => {
    expect(seedPassword({ SEED_PASSWORD: 'long-and-secret', isProduction: true })).toBe(
      'long-and-secret',
    );
  });

  it('is demo1234 locally and random in production', () => {
    expect(seedPassword({ SEED_PASSWORD: '', isProduction: false })).toBe('demo1234');
    const a = seedPassword({ SEED_PASSWORD: '', isProduction: true });
    const b = seedPassword({ SEED_PASSWORD: '', isProduction: true });
    expect(a).not.toBe('demo1234');
    expect(a.length).toBeGreaterThanOrEqual(24);
    expect(a).not.toBe(b);
  });
});
