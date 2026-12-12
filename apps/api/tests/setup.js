// apps/api/tests/setup.js
// Runs before every test file, before the app code is imported.
process.env.NODE_ENV = 'test';
process.env.MONGODB_URI ??= 'mongodb://placeholder/overridden-by-memory-server';
process.env.JWT_ACCESS_SECRET = 'test-secret-that-is-definitely-longer-than-32-chars';
process.env.WEB_URL = 'http://localhost:3000';
process.env.CORS_ORIGINS = 'http://localhost:3000';
