// apps/api/src/routes/workspaceRoutes.js
import {
  createWorkspaceSchema,
  inviteMemberSchema,
  reportSchema,
  searchQuerySchema,
  transferOwnershipSchema,
  updateMemberRoleSchema,
  updateWorkspaceSchema,
} from '@qup-space/shared';
import { Router } from 'express';
import * as invites from '../controllers/inviteController.js';
import * as members from '../controllers/memberController.js';
import * as moderation from '../controllers/moderationController.js';
import * as search from '../controllers/searchController.js';
import * as tasks from '../controllers/taskController.js';
import * as workspaces from '../controllers/workspaceController.js';
import { blockDemo } from '../middleware/demoGuard.js';
import { inviteLimiter, searchLimiter } from '../middleware/rateLimit.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { validate } from '../middleware/validate.js';
import { validateQuery } from '../middleware/validateQuery.js';
import { requireWorkspace } from '../middleware/workspaceAccess.js';
import commentRoutes from './commentRoutes.js';
import projectRoutes from './projectRoutes.js';
import taskRoutes from './taskRoutes.js';

const router = Router();

router.use(requireAuth);

router.get('/', workspaces.list);
router.post('/', validate(createWorkspaceSchema), workspaces.create);
router.get('/:workspaceId', requireWorkspace('guest'), workspaces.get);
router.patch(
  '/:workspaceId',
  requireWorkspace('admin'),
  validate(updateWorkspaceSchema),
  workspaces.update,
);
router.delete(
  '/:workspaceId',
  blockDemo('delete workspaces'),
  requireWorkspace('owner'),
  workspaces.remove,
);
router.post(
  '/:workspaceId/transfer-ownership',
  blockDemo('give workspaces away'),
  requireWorkspace('owner'),
  validate(transferOwnershipSchema),
  workspaces.transferOwnership,
);

router.get('/:workspaceId/members', requireWorkspace('guest'), members.list);
router.patch(
  '/:workspaceId/members/:userId',
  requireWorkspace('admin'),
  validate(updateMemberRoleSchema),
  members.updateRole,
);
router.delete(
  '/:workspaceId/members/:userId',
  blockDemo('remove people'),
  requireWorkspace('guest'),
  members.remove,
);

router.get('/:workspaceId/invites', requireWorkspace('admin'), invites.list);
router.post(
  '/:workspaceId/invites',
  inviteLimiter,
  blockDemo('send invites (they go out as real emails)'),
  requireWorkspace('admin'),
  validate(inviteMemberSchema),
  invites.create,
);
router.delete('/:workspaceId/invites/:inviteId', requireWorkspace('admin'), invites.revoke);

router.post(
  '/:workspaceId/reports',
  requireWorkspace('guest'),
  validate(reportSchema),
  moderation.report,
);

router.get('/:workspaceId/my-tasks', requireWorkspace('guest'), tasks.mine);
router.get(
  '/:workspaceId/search',
  searchLimiter,
  requireWorkspace('guest'),
  validateQuery(searchQuerySchema),
  search.search,
);
router.use('/:workspaceId/projects', projectRoutes);
router.use('/:workspaceId/tasks', taskRoutes);
router.use('/:workspaceId/comments', commentRoutes);

export default router;
