// apps/api/src/routes/projectRoutes.js
// Mounted at /workspaces/:workspaceId/projects
import {
  createProjectSchema,
  createTaskSchema,
  taskQuerySchema,
  updateProjectSchema,
  updateStatusesSchema,
} from '@qup-space/shared';
import { Router } from 'express';
import * as projects from '../controllers/projectController.js';
import * as tasks from '../controllers/taskController.js';
import { loadProject } from '../middleware/loadResources.js';
import { validate } from '../middleware/validate.js';
import { validateQuery } from '../middleware/validateQuery.js';
import { requireWorkspace } from '../middleware/workspaceAccess.js';

const router = Router({ mergeParams: true });

router.get('/', requireWorkspace('guest'), projects.list);
router.post('/', requireWorkspace('member'), validate(createProjectSchema), projects.create);

router.get('/:projectId', requireWorkspace('guest'), loadProject, projects.get);
router.patch(
  '/:projectId',
  requireWorkspace('member'),
  loadProject,
  validate(updateProjectSchema),
  projects.update,
);
router.put(
  '/:projectId/statuses',
  requireWorkspace('admin'),
  loadProject,
  validate(updateStatusesSchema),
  projects.updateStatuses,
);
router.delete('/:projectId', requireWorkspace('admin'), loadProject, projects.remove);

router.get(
  '/:projectId/tasks',
  requireWorkspace('guest'),
  loadProject,
  validateQuery(taskQuerySchema),
  tasks.list,
);
router.post(
  '/:projectId/tasks',
  requireWorkspace('member'),
  loadProject,
  validate(createTaskSchema),
  tasks.create,
);

export default router;
