// apps/api/src/routes/meRoutes.js
import {
  notificationSettingsSchema,
  registerDeviceSchema,
  unregisterDeviceSchema,
} from '@qup-space/shared';
import { Router } from 'express';
import * as me from '../controllers/meController.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.use(requireAuth);

router.post('/devices', validate(registerDeviceSchema), me.registerDevice);
router.delete('/devices', validate(unregisterDeviceSchema), me.unregisterDevice);
router.get('/notification-settings', me.getNotificationSettings);
router.patch(
  '/notification-settings',
  validate(notificationSettingsSchema),
  me.updateNotificationSettings,
);

export default router;
