// apps/api/src/routes/meRoutes.js
import {
  changeEmailSchema,
  changePasswordSchema,
  deleteAccountSchema,
  markReadSchema,
  notificationQuerySchema,
  notificationSettingsSchema,
  registerDeviceSchema,
  unregisterDeviceSchema,
  updateProfileSchema,
} from '@qup-space/shared';
import { Router } from 'express';
import * as account from '../controllers/accountController.js';
import * as me from '../controllers/meController.js';
import * as notifications from '../controllers/notificationController.js';
import { authLimiter, emailLimiter } from '../middleware/rateLimit.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { validate } from '../middleware/validate.js';
import { validateQuery } from '../middleware/validateQuery.js';

const router = Router();

router.use(requireAuth);

// Your account
router.patch('/', validate(updateProfileSchema), account.updateProfile);
router.post('/password', authLimiter, validate(changePasswordSchema), account.changePassword);
router.post('/email', emailLimiter, validate(changeEmailSchema), account.requestEmailChange);
router.delete('/email', account.cancelEmailChange);
router.get('/export', account.exportData);
router.get('/deletion-plan', account.deletionPlan);
router.post('/delete', authLimiter, validate(deleteAccountSchema), account.remove);

// Devices and notifications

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
