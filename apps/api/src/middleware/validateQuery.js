// apps/api/src/middleware/validateQuery.js
import { fieldErrors } from '@qup-space/shared';
import { AppError } from '../utils/AppError.js';

/** Validate `req.query` with a zod schema. Express 5's req.query is read-only, so the result goes to `req.validatedQuery`. */
export function validateQuery(schema) {
  return (req, _res, next) => {
    const result = schema.safeParse(req.query ?? {});
    if (!result.success) {
      return next(
        AppError.badRequest('Invalid query', fieldErrors(result.error), 'VALIDATION_ERROR'),
      );
    }
    req.validatedQuery = result.data;
    next();
  };
}
