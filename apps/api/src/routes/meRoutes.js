// apps/api/src/routes/meRoutes.js
import {
  markReadSchema,
  notificationQuerySchema,
  notificationSettingsSchema,
  registerDeviceSchema,
  unregisterDeviceSchema,
} from '@qup-space/shared';
import { Router } from 'express';
import * as me from '../controllers/meController.js';
import * as notifications from '../controllers/notificationController.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { validate } from '../middleware/validate.js';
import { validateQuery } from '../middleware/validateQuery.js';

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

router.get('/notifications', validateQuery(notificationQuerySchema), notifications.list);
router.post('/notifications/read', validate(markReadSchema), notifications.markRead);

export default router;
