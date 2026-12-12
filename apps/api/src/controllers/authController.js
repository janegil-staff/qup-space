// apps/api/src/controllers/authController.js
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { sendPasswordResetEmail, sendVerificationEmail } from '../services/emailService.js';
import { createWorkspace, personalWorkspaceName } from '../services/workspaceService.js';
import {
  issueRefreshToken,
  refreshTokenMaxAgeMs,
  revokeAllForUser,
  revokeRefreshToken,
  rotateRefreshToken,
  signAccessToken,
} from '../services/tokenService.js';
import { AppError } from '../utils/AppError.js';
import { randomToken, sha256 } from '../utils/crypto.js';

export const REFRESH_COOKIE = 'qs_refresh';
const VERIFY_TTL_MS = 24 * 60 * 60 * 1000;
const RESET_TTL_MS = 60 * 60 * 1000;

// ---------------------------------------------------------------- helpers

/** The mobile app sends `X-Client: mobile` and keeps the refresh token in SecureStore. */
function isMobile(req) {
  return req.get('x-client') === 'mobile';
}

function requestMeta(req) {
  return { userAgent: req.get('user-agent') || '', ip: req.ip || '' };
}

function cookieOptions() {
  return {
    httpOnly: true,
    secure: env.isProduction || env.COOKIE_SAMESITE === 'none',
    sameSite: env.COOKIE_SAMESITE,
    path: '/api/v1/auth',
  };
}

/** Web gets the refresh token as an httpOnly cookie; mobile gets it in the body. */
function sendSession(req, res, user, refreshToken, status = 200) {
  const body = { user, accessToken: signAccessToken(user) };
  if (isMobile(req)) {
    body.refreshToken = refreshToken;
  } else {
    res.cookie(REFRESH_COOKIE, refreshToken, {
      ...cookieOptions(),
      maxAge: refreshTokenMaxAgeMs(),
    });
  }
  res.status(status).json(body);
}

function readRefreshToken(req) {
  return req.body?.refreshToken || req.cookies?.[REFRESH_COOKIE] || null;
}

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

export async function refresh(req, res) {
  try {
    const { userId, refreshToken } = await rotateRefreshToken(
      readRefreshToken(req),
      requestMeta(req),
    );
    const user = await User.findById(userId);
    if (!user) throw AppError.unauthorized('User no longer exists', 'INVALID_REFRESH_TOKEN');
    sendSession(req, res, user, refreshToken);
  } catch (err) {
    res.clearCookie(REFRESH_COOKIE, cookieOptions());
    throw err;
  }
}

export async function logout(req, res) {
  await revokeRefreshToken(readRefreshToken(req));
  res.clearCookie(REFRESH_COOKIE, cookieOptions());
  res.status(204).end();
}

export async function logoutAll(req, res) {
  await revokeAllForUser(req.user._id);
  res.clearCookie(REFRESH_COOKIE, cookieOptions());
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

  user.emailVerifiedAt = new Date();
  user.emailVerificationTokenHash = undefined;
  user.emailVerificationExpires = undefined;
  await user.save();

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
  if (user) {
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
  await user.save();

  // Sign out every device after a password reset.
  await revokeAllForUser(user._id);
  res.json({ message: 'Password updated. Please log in with your new password.' });
}
