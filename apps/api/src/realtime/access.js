// apps/api/src/realtime/access.js
// Who may connect and join which rooms (backed by MongoDB).
import mongoose from 'mongoose';
import { Membership } from '../models/Membership.js';
import { Project } from '../models/Project.js';
import { User } from '../models/User.js';
import { verifyAccessToken } from '../services/tokenService.js';

export const defaultAccess = {
  /** Returns the public user for a valid access token, or throws. */
  async authenticate(token) {
    const userId = verifyAccessToken(token);
    const user = await User.findById(userId).select('name avatarUrl');
    if (!user) throw new Error('user not found');
    return { id: user.id, name: user.name, avatarUrl: user.avatarUrl ?? null };
  },

  async canJoinWorkspace(userId, workspaceId) {
    if (!mongoose.isValidObjectId(workspaceId)) return false;
    return Boolean(await Membership.exists({ workspace: workspaceId, user: userId }));
  },

  /** Returns the project's workspace id if the user may view it, else null. */
  async canJoinProject(userId, projectId) {
    if (!mongoose.isValidObjectId(projectId)) return null;
    const project = await Project.findById(projectId).select('workspace');
    if (!project) return null;
    const member = await Membership.exists({ workspace: project.workspace, user: userId });
    return member ? project.workspace.toString() : null;
  },
};
