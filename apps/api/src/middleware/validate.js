// apps/api/src/middleware/validate.js
import { fieldErrors } from '@qup-space/shared';
import { AppError } from '../utils/AppError.js';

/** Validate `req.body` with a zod schema and replace it with the parsed data. */
export function validate(schema) {
  return (req, _res, next) => {
    const result = schema.safeParse(req.body ?? {});
    if (!result.success) {
      return next(
        AppError.badRequest('Validation failed', fieldErrors(result.error), 'VALIDATION_ERROR'),
      );
    }
    req.body = result.data;
    next();
  };
}
