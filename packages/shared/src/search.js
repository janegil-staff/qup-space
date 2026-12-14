// packages/shared/src/search.js
import { z } from 'zod';

export const SEARCH_DEFAULT_LIMIT = 8;
export const SEARCH_MAX_LIMIT = 20;

/** GET /workspaces/:id/search?q=&limit= */
export const searchQuerySchema = z.object({
  q: z
    .string({ error: 'Type something to search for' })
    .trim()
    .min(1, 'Type something to search for')
    .max(100, 'Search is limited to 100 characters'),
  limit: z.coerce.number().int().min(1).max(SEARCH_MAX_LIMIT).default(SEARCH_DEFAULT_LIMIT),
});

/**
 * "web-24", "WEB 24" or "WEB24" → { key: 'WEB', number: 24 }; anything else → null.
 * Project keys are letters and digits starting with a letter (see suggestKey in the API).
 */
export function parseTaskKey(text) {
  const match = /^\s*([a-z][a-z0-9]{0,9}?)[\s-]?(\d{1,7})\s*$/i.exec(text ?? '');
  if (!match) return null;
  return { key: match[1].toUpperCase(), number: Number(match[2]) };
}
