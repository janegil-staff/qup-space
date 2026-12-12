// apps/api/src/services/workspaceService.js
import { Activity } from '../models/Activity.js';
import { Comment } from '../models/Comment.js';
import { Invite } from '../models/Invite.js';
import { Membership } from '../models/Membership.js';
import { Notification } from '../models/Notification.js';
import { Project } from '../models/Project.js';
import { Task } from '../models/Task.js';
import { Workspace } from '../models/Workspace.js';
import { randomToken } from '../utils/crypto.js';

const SPECIAL = { æ: 'ae', ø: 'o', å: 'a', ß: 'ss' };

/** "Qup DA – Ølstue" → "qup-da-olstue" */
export function slugify(name) {
  const base = name
    .toLowerCase()
    .replace(/[æøåß]/g, (c) => SPECIAL[c])
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
    .replace(/-+$/g, '');
  return base || 'workspace';
}

function uniqueSuffix() {
  return (
    randomToken(6)
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '')
      .slice(0, 6) || 'x'
  );
}

export function personalWorkspaceName(user) {
  const first = user.name.trim().split(/\s+/)[0];
  return `${first}'s workspace`;
}

/** Create a workspace and make `owner` its owner. */
export async function createWorkspace({ name, owner }) {
  let workspace;
  for (let attempt = 0; attempt < 3 && !workspace; attempt++) {
    try {
      workspace = await Workspace.create({
        name,
        slug: `${slugify(name)}-${uniqueSuffix()}`,
        owner: owner._id,
      });
    } catch (err) {
      if (err?.code !== 11000 || attempt === 2) throw err;
    }
  }

  try {
    await Membership.create({ workspace: workspace._id, user: owner._id, role: 'owner' });
  } catch (err) {
    await workspace.deleteOne();
    throw err;
  }
  return workspace;
}

/** Delete a workspace and everything that belongs to it. */
export async function deleteWorkspace(workspace) {
  await Promise.all([
    Membership.deleteMany({ workspace: workspace._id }),
    Invite.deleteMany({ workspace: workspace._id }),
    Project.deleteMany({ workspace: workspace._id }),
    Task.deleteMany({ workspace: workspace._id }),
    Comment.deleteMany({ workspace: workspace._id }),
    Activity.deleteMany({ workspace: workspace._id }),
    Notification.deleteMany({ workspace: workspace._id }),
  ]);
  await workspace.deleteOne();
}

/** Workspace JSON with the current user's role (and optional extras). */
export function workspaceView(workspace, role, extra = {}) {
  return { ...workspace.toJSON(), role, ...extra };
}
