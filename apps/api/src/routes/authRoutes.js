// apps/api/src/routes/authRoutes.js
import {
  confirmEmailChangeSchema,
  forgotPasswordSchema,
  loginSchema,
  refreshSchema,
  registerSchema,
  resetPasswordSchema,
  verifyEmailSchema,
} from '@qup-space/shared';
import { Router } from 'express';
import * as account from '../controllers/accountController.js';
import * as auth from '../controllers/authController.js';
import { blockDemo } from '../middleware/demoGuard.js';
import { authLimiter, emailLimiter } from '../middleware/rateLimit.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.post('/register', authLimiter, validate(registerSchema), auth.register);
router.post('/login', authLimiter, validate(loginSchema), auth.login);
router.post('/demo', authLimiter, auth.demo);
router.post('/refresh', authLimiter, validate(refreshSchema), auth.refresh);
router.post('/logout', validate(refreshSchema), auth.logout);
router.post('/logout-all', requireAuth, blockDemo('log out every visitor'), auth.logoutAll);
router.get('/me', requireAuth, auth.me);

router.post('/verify-email', authLimiter, validate(verifyEmailSchema), auth.verifyEmail);
router.post('/resend-verification', emailLimiter, requireAuth, auth.resendVerification);
router.post('/forgot-password', emailLimiter, validate(forgotPasswordSchema), auth.forgotPassword);
router.post(
  '/confirm-email',
  authLimiter,
  validate(confirmEmailChangeSchema),
  account.confirmEmailChange,
);
router.post('/reset-password', authLimiter, validate(resetPasswordSchema), auth.resetPassword);

export default router;
