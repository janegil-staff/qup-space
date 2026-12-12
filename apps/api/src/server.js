// apps/api/src/server.js
import { createApp } from './app.js';
import { connectDb, disconnectDb } from './config/db.js';
import { env } from './config/env.js';

async function main() {
  await connectDb(env.MONGODB_URI);
  console.log('✓ MongoDB connected');

  const app = createApp();
  const server = app.listen(env.PORT, () => {
    console.log(`✓ Qup Space API on http://localhost:${env.PORT} (${env.NODE_ENV})`);
  });

  const shutdown = (signal) => {
    console.log(`${signal} received, shutting down…`);
    server.close(async () => {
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
