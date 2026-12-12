// apps/api/src/routes/taskRoutes.js
// Mounted at /workspaces/:workspaceId/tasks
import { commentSchema, moveTaskSchema, updateTaskSchema } from '@qup-space/shared';
import { Router } from 'express';
import * as activity from '../controllers/activityController.js';
import * as comments from '../controllers/commentController.js';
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

// Guests can read and join the conversation.
router.get('/:taskId/comments', requireWorkspace('guest'), loadTask, comments.list);
router.post(
  '/:taskId/comments',
  requireWorkspace('guest'),
  loadTask,
  validate(commentSchema),
  comments.create,
);
router.get('/:taskId/activity', requireWorkspace('guest'), loadTask, activity.list);

export default router;
