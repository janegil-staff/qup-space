// apps/api/src/jobs/demoReset.js
// Keeps the public demo fresh: rebuilds it once a night, and creates it if it's missing.
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { resetDemoData } from '../seed/run.js';
import { DEMO_EMAIL, demoResetDue, seedPassword } from '../services/demo.js';

let running = null;

/** Rebuild the demo data. Concurrent calls share one rebuild. */
export function rebuildDemo() {
  running ??= resetDemoData({ password: seedPassword() }).finally(() => {
    running = null;
  });
  return running;
}

/** The demo user, creating the demo data first if it doesn't exist yet. */
export async function ensureDemoUser() {
  let user = await User.findOne({ email: DEMO_EMAIL });
  if (!user) {
    await rebuildDemo();
    user = await User.findOne({ email: DEMO_EMAIL });
  }
  return user;
}

export async function runDemoReset(now = new Date()) {
  const user = await User.findOne({ email: DEMO_EMAIL }, '_id').lean();
  // The ObjectId holds the real insert time (createdAt is backdated to look lived-in).
  const builtAt = user ? user._id.getTimestamp() : null;
  if (!demoResetDue(now, builtAt, env.DEMO_RESET_HOUR_UTC)) return false;
  await rebuildDemo();
  console.log(`✓ Demo data rebuilt (${now.toISOString()})`);
  return true;
}

/** Checks every 10 minutes while DEMO_ENABLED is on. Returns a stop function. */
export function startDemoResetJob(intervalMs = 10 * 60_000) {
  if (!env.DEMO_ENABLED) return () => {};
  const tick = () =>
    runDemoReset().catch((err) => console.error('Demo reset failed:', err.message));
  const timer = setInterval(tick, intervalMs);
  timer.unref();
  tick();
  return () => clearInterval(timer);
}
