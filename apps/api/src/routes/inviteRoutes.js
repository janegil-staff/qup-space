// apps/api/src/routes/inviteRoutes.js
import { acceptInviteSchema } from '@qup-space/shared';
import { Router } from 'express';
import * as invites from '../controllers/inviteController.js';
import { authLimiter } from '../middleware/rateLimit.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.post('/accept', requireAuth, validate(acceptInviteSchema), invites.accept);
router.get('/:token', authLimiter, invites.preview);

export default router;
