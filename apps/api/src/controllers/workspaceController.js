// apps/api/src/controllers/workspaceController.js
import { Membership } from '../models/Membership.js';
import { createWorkspace, deleteWorkspace, workspaceView } from '../services/workspaceService.js';
import { publishWorkspace } from '../realtime/publish.js';
import { AppError } from '../utils/AppError.js';

export async function list(req, res) {
  const memberships = await Membership.find({ user: req.user._id })
    .populate('workspace')
    .sort({ joinedAt: 1 });

  const workspaces = memberships
    .filter((m) => m.workspace)
    .map((m) => workspaceView(m.workspace, m.role));
  res.json({ workspaces });
}

export async function create(req, res) {
  const workspace = await createWorkspace({ name: req.body.name, owner: req.user });
  res.status(201).json({ workspace: workspaceView(workspace, 'owner') });
}

export async function get(req, res) {
  const memberCount = await Membership.countDocuments({ workspace: req.workspace._id });
  res.json({ workspace: workspaceView(req.workspace, req.membership.role, { memberCount }) });
}

export async function update(req, res) {
  if (req.body.name !== undefined) req.workspace.name = req.body.name;
  await req.workspace.save();
  publishWorkspace(req, 'workspace:updated', { workspace: req.workspace.toJSON() });
  res.json({ workspace: workspaceView(req.workspace, req.membership.role) });
}

export async function remove(req, res) {
  await deleteWorkspace(req.workspace);
  publishWorkspace(req, 'workspace:deleted', { id: req.workspace.id });
  res.status(204).end();
}

export async function transferOwnership(req, res) {
  const { userId } = req.body;
  if (userId === req.user._id.toString()) {
    throw AppError.badRequest('You already own this workspace', undefined, 'ALREADY_OWNER');
  }

  const target = await Membership.findOne({ workspace: req.workspace._id, user: userId });
  if (!target)
    throw AppError.notFound('That user is not a member of this workspace', 'MEMBER_NOT_FOUND');

  target.role = 'owner';
  await target.save();
  req.membership.role = 'admin';
  await req.membership.save();
  req.workspace.owner = target.user;
  await req.workspace.save();
  publishWorkspace(req, 'members:changed', {});

  res.json({ workspace: workspaceView(req.workspace, 'admin') });
}
