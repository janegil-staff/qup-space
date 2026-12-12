// apps/api/src/middleware/requireAuth.js
import { User } from '../models/User.js';
import { readAccessToken } from '../services/tokenService.js';
import { AppError } from '../utils/AppError.js';

/** Requires `Authorization: Bearer <accessToken>`. Sets `req.user`. */
export async function requireAuth(req, _res, next) {
  const header = req.get('authorization') || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) {
    throw AppError.unauthorized('Missing access token', 'NO_TOKEN');
  }

  const { userId, issuedAt } = readAccessToken(token);
  const user = await User.findById(userId);
  if (!user || !user.acceptsTokenIssuedAt(issuedAt)) {
    throw AppError.unauthorized('This session has ended; please log in again', 'SESSION_ENDED');
  }

  req.user = user;
  next();
}
