// apps/api/src/routes/taskRoutes.js
// Mounted at /workspaces/:workspaceId/tasks
import { moveTaskSchema, updateTaskSchema } from '@qup-space/shared';
import { Router } from 'express';
import * as tasks from '../controllers/taskController.js';
import { loadTask } from '../middleware/loadResources.js';
import { validate } from '../middleware/validate.js';
import { requireWorkspace } from '../middleware/workspaceAccess.js';

const router = Router({ mergeParams: true });

router.get('/:taskId', requireWorkspace('guest'), loadTask, tasks.get);
router.patch(
  '/:taskId',
  requireWorkspace('member'),
  loadTask,
  validate(updateTaskSchema),
  tasks.update,
);
router.post(
  '/:taskId/move',
  requireWorkspace('member'),
  loadTask,
  validate(moveTaskSchema),
  tasks.move,
);
router.delete('/:taskId', requireWorkspace('member'), loadTask, tasks.remove);

export default router;
