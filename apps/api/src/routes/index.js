// apps/api/src/routes/index.js
import { Router } from 'express';
import authRoutes from './authRoutes.js';
import inviteRoutes from './inviteRoutes.js';
import meRoutes from './meRoutes.js';
import workspaceRoutes from './workspaceRoutes.js';

const router = Router();

router.use('/auth', authRoutes);
router.use('/workspaces', workspaceRoutes);
router.use('/invites', inviteRoutes);
router.use('/me', meRoutes);

export default router;
