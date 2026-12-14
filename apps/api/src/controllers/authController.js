// apps/api/src/controllers/authController.js
import { env } from '../config/env.js';
import { ensureDemoUser } from '../jobs/demoReset.js';
import { User } from '../models/User.js';
import { isDemoUser } from '../services/demo.js';
import { sendPasswordResetEmail, sendVerificationEmail } from '../services/emailService.js';
import { createWorkspace, personalWorkspaceName } from '../services/workspaceService.js';
import {
  REFRESH_COOKIE,
  clearRefreshCookie,
  endAllSessions,
  readRefreshToken,
  requestMeta,
  sendSession,
} from '../services/session.js';
import {
  issueRefreshToken,
  revokeRefreshToken,
  rotateRefreshToken,
} from '../services/tokenService.js';
import { AppError } from '../utils/AppError.js';
import { randomToken, sha256 } from '../utils/crypto.js';

export { REFRESH_COOKIE };
const VERIFY_TTL_MS = 24 * 60 * 60 * 1000;
const RESET_TTL_MS = 60 * 60 * 1000;

// ---------------------------------------------------------------- helpers

async function createVerification(user) {
  const token = randomToken();
  user.emailVerificationTokenHash = sha256(token);
  user.emailVerificationExpires = new Date(Date.now() + VERIFY_TTL_MS);
  await user.save();
  await sendVerificationEmail(user, token);
}

// ---------------------------------------------------------------- handlers

export async function register(req, res) {
  const { name, email, password } = req.body;

  if (await User.exists({ email })) {
    throw AppError.conflict('An account with this email already exists', 'EMAIL_TAKEN');
  }

  const user = new User({ name, email });
  await user.setPassword(password);
  user.lastLoginAt = new Date();
  await user.save();
  await createWorkspace({ name: personalWorkspaceName(user), owner: user });
  await createVerification(user);

  const refreshToken = await issueRefreshToken(user._id, requestMeta(req));
  sendSession(req, res, user, refreshToken, 201);
}

export async function login(req, res) {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+passwordHash');

  const ok = user ? await user.checkPassword(password) : await User.fakePasswordCheck(password);
  if (!user || !ok) {
    throw AppError.unauthorized('Invalid email or password', 'INVALID_CREDENTIALS');
  }

  user.lastLoginAt = new Date();
  await user.save();

  const refreshToken = await issueRefreshToken(user._id, requestMeta(req));
  sendSession(req, res, user, refreshToken);
}

/**
 * POST /auth/demo — log in as the shared demo user, no password. Only while DEMO_ENABLED is on;
 * creates the demo data first if it's missing.
 */
export async function demo(req, res) {
  if (!env.DEMO_ENABLED) throw AppError.notFound('The demo is not available', 'DEMO_DISABLED');
  const user = await ensureDemoUser();
  if (!user) throw new AppError(503, 'DEMO_UNAVAILABLE', 'The demo is being set up, try again');
  user.lastLoginAt = new Date();
  await user.save();
  const refreshToken = await issueRefreshToken(user._id, requestMeta(req));
  sendSession(req, res, user, refreshToken);
}

export async function refresh(req, res) {
  try {
    const { userId, refreshToken } = await rotateRefreshToken(
      readRefreshToken(req),
      requestMeta(req),
    );
    const user = await User.findById(userId);
    if (!user || user.deletedAt) {
      throw AppError.unauthorized('User no longer exists', 'INVALID_REFRESH_TOKEN');
    }
    sendSession(req, res, user, refreshToken);
  } catch (err) {
    clearRefreshCookie(res);
    throw err;
  }
}

export async function logout(req, res) {
  await revokeRefreshToken(readRefreshToken(req));
  clearRefreshCookie(res);
  res.status(204).end();
}

/** End every session on every device, including this one. */
export async function logoutAll(req, res) {
  await endAllSessions(req.user);
  clearRefreshCookie(res);
  res.status(204).end();
}

export async function me(req, res) {
  res.json({ user: req.user });
}

export async function verifyEmail(req, res) {
  const user = await User.findOne({
    emailVerificationTokenHash: sha256(req.body.token),
    emailVerificationExpires: { $gt: new Date() },
  });
  if (!user)
    throw AppError.badRequest('This link is invalid or has expired', undefined, 'INVALID_TOKEN');

  // The token stays valid until it expires, so opening the link twice (two tabs, a double
  // click, a mail app that opens links twice) still says "verified" instead of an error.
  // It can only ever verify this one address, and a new link replaces it.
  if (!user.emailVerifiedAt) {
    user.emailVerifiedAt = new Date();
    await user.save();
  }

  res.json({ user });
}

export async function resendVerification(req, res) {
  if (req.user.emailVerifiedAt) {
    return res.json({ message: 'Email is already verified' });
  }
  await createVerification(req.user);
  res.json({ message: 'Verification email sent' });
}

export async function forgotPassword(req, res) {
  const user = await User.findOne({ email: req.body.email });
  if (user && !isDemoUser(user)) {
    const token = randomToken();
    user.passwordResetTokenHash = sha256(token);
    user.passwordResetExpires = new Date(Date.now() + RESET_TTL_MS);
    await user.save();
    await sendPasswordResetEmail(user, token);
  }
  // Same answer either way, so the endpoint can't be used to find accounts.
  res.json({ message: 'If an account exists for this email, a reset link has been sent' });
}

export async function resetPassword(req, res) {
  const user = await User.findOne({
    passwordResetTokenHash: sha256(req.body.token),
    passwordResetExpires: { $gt: new Date() },
  });
  if (!user)
    throw AppError.badRequest('This link is invalid or has expired', undefined, 'INVALID_TOKEN');

  await user.setPassword(req.body.password);
  user.passwordResetTokenHash = undefined;
  user.passwordResetExpires = undefined;
  // Clicking the emailed link proves the user owns the address.
  user.emailVerifiedAt ??= new Date();
  // Sign out every device after a password reset.
  await endAllSessions(user);
  res.json({ message: 'Password updated. Please log in with your new password.' });
}
