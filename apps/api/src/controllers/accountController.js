// apps/api/src/controllers/accountController.js
// The logged-in user's own account: profile, password, email, export and deletion.
import { User } from '../models/User.js';
import {
  deleteAccount,
  exportAccount,
  ownedWorkspacePlan,
  planView,
} from '../services/accountService.js';
import {
  sendEmailChangeEmail,
  sendEmailChangeNotice,
  sendPasswordChangedEmail,
} from '../services/emailService.js';
import {
  clearRefreshCookie,
  endAllSessions,
  requestMeta,
  sendSession,
} from '../services/session.js';
import { issueRefreshToken } from '../services/tokenService.js';
import { AppError } from '../utils/AppError.js';
import { randomToken, sha256 } from '../utils/crypto.js';

const EMAIL_CHANGE_TTL_MS = 24 * 60 * 60 * 1000;

/** Re-load the user with the password hash and check it. 400 (not 401) so clients don't refresh. */
async function requirePassword(userId, password, field) {
  const user = await User.findById(userId).select('+passwordHash');
  if (!(await user.checkPassword(password))) {
    throw AppError.badRequest('Wrong password', { [field]: 'Wrong password' }, 'WRONG_PASSWORD');
  }
  return user;
}

export async function updateProfile(req, res) {
  req.user.name = req.body.name;
  await req.user.save();
  res.json({ user: req.user });
}

/**
 * Change the password. Every other device is logged out; this one gets a fresh session
 * in the response, so the user stays logged in here.
 */
export async function changePassword(req, res) {
  const user = await requirePassword(req.user._id, req.body.currentPassword, 'currentPassword');
  await user.setPassword(req.body.newPassword);
  // Other devices are logged out; the socket that made this request keeps going.
  await endAllSessions(user, { exceptSocketId: req.get('x-socket-id') });
  const refreshToken = await issueRefreshToken(user._id, requestMeta(req));
  await sendPasswordChangedEmail(user);
  sendSession(req, res, user, refreshToken);
}

/** Start an email change. The new address must confirm before it is used. */
export async function requestEmailChange(req, res) {
  const { email } = req.body;
  const user = await requirePassword(req.user._id, req.body.password, 'password');

  if (email === user.email) {
    throw AppError.badRequest(
      'That is already your email',
      { email: 'That is already your email' },
      'SAME_EMAIL',
    );
  }
  if (await User.exists({ email })) {
    throw AppError.conflict('An account with this email already exists', 'EMAIL_TAKEN');
  }

  const token = randomToken();
  user.pendingEmail = email;
  user.emailChangeTokenHash = sha256(token);
  user.emailChangeExpires = new Date(Date.now() + EMAIL_CHANGE_TTL_MS);
  await user.save();

  await sendEmailChangeEmail(user, email, token);
  await sendEmailChangeNotice(user, email);
  res.json({ user });
}

export async function cancelEmailChange(req, res) {
  req.user.pendingEmail = null;
  req.user.emailChangeTokenHash = undefined;
  req.user.emailChangeExpires = undefined;
  await req.user.save();
  res.json({ user: req.user });
}

/** Public: the link in the email works even when you're logged out on that device. */
export async function confirmEmailChange(req, res) {
  const user = await User.findOne({
    emailChangeTokenHash: sha256(req.body.token),
    emailChangeExpires: { $gt: new Date() },
    deletedAt: null,
  });
  if (!user?.pendingEmail) {
    throw AppError.badRequest('This link is invalid or has expired', undefined, 'INVALID_TOKEN');
  }
  if (await User.exists({ email: user.pendingEmail, _id: { $ne: user._id } })) {
    throw AppError.conflict('An account with this email already exists', 'EMAIL_TAKEN');
  }

  user.email = user.pendingEmail;
  user.emailVerifiedAt = new Date();
  user.pendingEmail = null;
  user.emailChangeTokenHash = undefined;
  user.emailChangeExpires = undefined;
  await user.save();
  res.json({ email: user.email });
}

export async function exportData(req, res) {
  const data = await exportAccount(req.user);
  const day = new Date().toISOString().slice(0, 10);
  res.set('Content-Disposition', `attachment; filename="qup-space-export-${day}.json"`);
  res.json(data);
}

/** What will happen to the workspaces you own, shown before you confirm deletion. */
export async function deletionPlan(req, res) {
  res.json({ workspaces: planView(await ownedWorkspacePlan(req.user._id)) });
}

export async function remove(req, res) {
  const user = await requirePassword(req.user._id, req.body.password, 'password');
  await deleteAccount(user, { exceptSocketId: req.get('x-socket-id') });
  clearRefreshCookie(res);
  res.status(204).end();
}
