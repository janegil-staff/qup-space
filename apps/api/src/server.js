// apps/api/src/server.js
import { createServer } from 'node:http';
import { createApp } from './app.js';
import { connectDb, disconnectDb } from './config/db.js';
import { env, productionWarnings } from './config/env.js';
import { startDemoResetJob } from './jobs/demoReset.js';
import { startDueReminderJob } from './jobs/dueReminders.js';
import { closeRealtime, initRealtime } from './realtime/socket.js';

async function main() {
  for (const w of productionWarnings()) console.warn(`⚠ ${w}`);
  await connectDb(env.MONGODB_URI);
  console.log('✓ MongoDB connected');

  const app = createApp();
  const server = createServer(app);
  initRealtime(server);
  const stopReminders = startDueReminderJob();
  const stopDemo = startDemoResetJob();
  const stopJobs = () => {
    stopReminders();
    stopDemo();
  };
  if (env.DEMO_ENABLED)
    console.log(`✓ Public demo on, rebuilt daily after ${env.DEMO_RESET_HOUR_UTC}:00 UTC`);
  server.listen(env.PORT, () => {
    console.log(`✓ Qup Space API on http://localhost:${env.PORT} (${env.NODE_ENV}), real-time on`);
  });

  const shutdown = (signal) => {
    console.log(`${signal} received, shutting down…`);
    stopJobs();
    server.close(async () => {
      await closeRealtime();
      await disconnectDb();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10_000).unref();
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

main().catch((err) => {
  console.error('✗ Failed to start:', err.message);
  process.exit(1);
});
