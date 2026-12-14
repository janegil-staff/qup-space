// apps/api/src/middleware/demoGuard.js
import { isDemoUser } from '../services/demo.js';
import { AppError } from '../utils/AppError.js';

/**
 * Stop the shared demo user from doing things that would spoil the demo for the next visitor
 * or send real email (changing the password, deleting the workspace, inviting people, …).
 * Use after requireAuth.
 */
export function blockDemo(what) {
  return (req, _res, next) => {
    if (isDemoUser(req.user)) {
      throw AppError.forbidden(
        `The demo account can't ${what}. Create your own free workspace to try it.`,
        'DEMO_READ_ONLY',
      );
    }
    next();
  };
}
