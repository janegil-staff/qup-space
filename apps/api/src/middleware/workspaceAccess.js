// apps/api/src/middleware/workspaceAccess.js
import { hasRole } from '@qup-space/shared';
import mongoose from 'mongoose';
import { Membership } from '../models/Membership.js';
import { Workspace } from '../models/Workspace.js';
import { AppError } from '../utils/AppError.js';

function notFound() {
  return AppError.notFound('Workspace not found', 'WORKSPACE_NOT_FOUND');
}

/**
 * Requires the logged-in user to be a member of `:workspaceId` with at least `minRole`.
 * Non-members get 404 (so workspace ids can't be probed); members with too low a role get 403.
 * Sets `req.workspace` and `req.membership`.
 */
export function requireWorkspace(minRole = 'guest') {
  return async (req, _res, next) => {
    const { workspaceId } = req.params;
    if (!mongoose.isValidObjectId(workspaceId)) throw notFound();

    const membership = await Membership.findOne({ workspace: workspaceId, user: req.user._id });
    if (!membership) throw notFound();
    if (!hasRole(membership.role, minRole)) {
      throw AppError.forbidden(`This needs the ${minRole} role or higher`, 'INSUFFICIENT_ROLE');
    }

    const workspace = await Workspace.findById(workspaceId);
    if (!workspace) throw notFound();

    req.workspace = workspace;
    req.membership = membership;
    next();
  };
}
