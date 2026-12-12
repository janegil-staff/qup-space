// apps/api/src/routes/commentRoutes.js
// Mounted at /workspaces/:workspaceId/comments
import { commentSchema } from '@qup-space/shared';
import { Router } from 'express';
import * as comments from '../controllers/commentController.js';
import { validate } from '../middleware/validate.js';
import { requireWorkspace } from '../middleware/workspaceAccess.js';

const router = Router({ mergeParams: true });

router.patch('/:commentId', requireWorkspace('guest'), validate(commentSchema), comments.update);
router.delete('/:commentId', requireWorkspace('guest'), comments.remove);

export default router;
