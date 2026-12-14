// apps/api/src/seed/run.js
// Creates (or re-creates) the demo account. Run with:  npm run seed
//
//   --large[=N]     also add a "Load test" project with N tasks (default 400)
//   --remove        only delete the demo data
//   --allow-remote  allow a database that isn't on this computer (e.g. Atlas)
//
// Running it again replaces the demo data; nothing else in the database is touched.
import { pathToFileURL } from 'node:url';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDb, disconnectDb } from '../config/db.js';
import { env } from '../config/env.js';
import { Activity } from '../models/Activity.js';
import { Comment } from '../models/Comment.js';
import { Invite } from '../models/Invite.js';
import { Membership } from '../models/Membership.js';
import { Notification } from '../models/Notification.js';
import { Project } from '../models/Project.js';
import { PushDevice } from '../models/PushDevice.js';
import { RefreshToken } from '../models/RefreshToken.js';
import { Task } from '../models/Task.js';
import { User } from '../models/User.js';
import { Workspace } from '../models/Workspace.js';
import { seedPassword } from '../services/demo.js';
import { DEMO_EMAIL, PEOPLE, WORKSPACES } from './content.js';
import { buildDemoData } from './demoData.js';

/** Collection order for inserting; references only point backwards. */
export const COLLECTIONS = [
  ['users', User],
  ['workspaces', Workspace],
  ['memberships', Membership],
  ['projects', Project],
  ['tasks', Task],
  ['comments', Comment],
  ['activities', Activity],
  ['notifications', Notification],
];

/** Turn plain objects into validated documents, ready for a raw insert that keeps our dates. */
export async function toDocuments(Model, docs) {
  return Promise.all(
    docs.map(async (plain) => {
      const doc = new Model(plain);
      try {
        await doc.validate();
      } catch (error) {
        throw new Error(`${Model.modelName}: ${error.message}`);
      }
      return doc.toObject({ depopulate: true, virtuals: false, transform: false });
    }),
  );
}

/** Delete everything the seed created before: demo users, demo workspaces and all they hold. */
export async function removeDemoData() {
  const emails = PEOPLE.map((p) => p.email);
  const users = await User.find({ email: { $in: emails } }, '_id').lean();
  const userIds = users.map((u) => u._id);
  const workspaces = await Workspace.find(
    { $or: [{ slug: { $in: WORKSPACES.map((w) => w.slug) } }, { owner: { $in: userIds } }] },
    '_id',
  ).lean();
  const wsIds = workspaces.map((w) => w._id);

  const inWorkspaces = { workspace: { $in: wsIds } };
  await Promise.all([
    Task.deleteMany(inWorkspaces),
    Project.deleteMany(inWorkspaces),
    Comment.deleteMany(inWorkspaces),
    Activity.deleteMany(inWorkspaces),
    Invite.deleteMany({ $or: [inWorkspaces, { email: { $in: emails } }] }),
    Notification.deleteMany({ $or: [inWorkspaces, { user: { $in: userIds } }] }),
    Membership.deleteMany({ $or: [inWorkspaces, { user: { $in: userIds } }] }),
    RefreshToken.deleteMany({ user: { $in: userIds } }),
    PushDevice.deleteMany({ user: { $in: userIds } }),
  ]);
  await Workspace.deleteMany({ _id: { $in: wsIds } });
  await User.deleteMany({ _id: { $in: userIds } });
  return { users: userIds.length, workspaces: wsIds.length };
}

/**
 * Replace the demo data with a fresh copy (used by `npm run seed` and the nightly demo reset).
 * Expects an open database connection. Returns the documents that were written.
 */
export async function resetDemoData({ password, large = 0, now = new Date() }) {
  await removeDemoData();
  // Unique indexes (emails, slugs, task numbers) must exist before raw inserts.
  await Promise.all(COLLECTIONS.map(([, Model]) => Model.createIndexes()));
  const passwordHash = await bcrypt.hash(password, 12);
  const data = buildDemoData({ now, passwordHash, large });
  await writeDemoData(data);
  return data;
}

export async function writeDemoData(data) {
  for (const [name, Model] of COLLECTIONS) {
    const docs = await toDocuments(Model, data[name]);
    for (let i = 0; i < docs.length; i += 1000) {
      await Model.collection.insertMany(docs.slice(i, i + 1000), { ordered: true });
    }
  }
}

function parseArgs(argv) {
  const args = { large: 0, remove: false, allowRemote: false };
  for (const arg of argv) {
    if (arg === '--remove') args.remove = true;
    else if (arg === '--allow-remote') args.allowRemote = true;
    else if (arg === '--large') args.large = 400;
    else if (arg.startsWith('--large=')) args.large = Number(arg.split('=')[1]);
    else throw new Error(`Unknown option ${arg}. Use --large[=N], --remove or --allow-remote.`);
  }
  if (!Number.isInteger(args.large) || args.large < 0 || args.large > 5000) {
    throw new Error('--large must be a number between 1 and 5000');
  }
  return args;
}

/** A database on this computer (or in docker-compose), which is safe to fill with demo data. */
export function isLocalDatabase(uri) {
  return /^mongodb:\/\/([^@/]*@)?(localhost|127\.0\.0\.1|\[::1\]|mongo|mongodb)(:\d+)?(\/|$)/i.test(
    uri,
  );
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const allowRemote = args.allowRemote || env.SEED_ALLOW_REMOTE;
  if ((!isLocalDatabase(env.MONGODB_URI) || env.isProduction) && !allowRemote) {
    console.error(
      'MONGODB_URI is not a local database. The seed replaces the demo account there too;\n' +
        'if that is what you want, run it again with --allow-remote\n' +
        '(or put SEED_ALLOW_REMOTE=true in your local apps/api/.env).',
    );
    process.exit(1);
  }

  await connectDb(env.MONGODB_URI);
  const host = mongoose.connection.host;
  const removed = await removeDemoData();
  if (removed.users || removed.workspaces) {
    console.log(
      `Removed the old demo data (${removed.users} users, ${removed.workspaces} workspaces).`,
    );
  }
  if (args.remove) {
    await disconnectDb();
    return;
  }

  const password = seedPassword();
  const data = await resetDemoData({ password, large: args.large });
  await disconnectDb();

  const count = (name) => data[name].length.toLocaleString('en');
  console.log(`
Demo data is ready on ${host}:
  ${count('workspaces')} workspaces, ${count('projects')} projects, ${count('tasks')} tasks,
  ${count('comments')} comments, ${count('activities')} history entries, ${count('notifications')} inbox items

Log in as  ${DEMO_EMAIL}  /  ${password}
Teammates (same password): ${PEOPLE.filter((p) => p.email !== DEMO_EMAIL)
    .map((p) => p.email)
    .join(', ')}
`);
}

// Only run when started as a script, not when imported by tests.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(async (err) => {
    const unreachable = /ECONNREFUSED|ENOTFOUND|Server selection timed out/.test(err.message);
    console.error(
      unreachable
        ? `Could not reach MongoDB (${err.message}).\nIs it running? On a Mac: brew services start mongodb-community`
        : err.message,
    );
    await disconnectDb().catch(() => {});
    process.exit(1);
  });
}
