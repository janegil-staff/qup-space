// packages/shared/src/comments.js
import { z } from 'zod';

export const COMMENT_MAX = 5000;

export const commentSchema = z.object({
  body: z
    .string({ error: 'Write a comment first' })
    .trim()
    .min(1, { error: 'Write a comment first' })
    .max(COMMENT_MAX, { error: `Comments can be at most ${COMMENT_MAX} characters` }),
});

export const markReadSchema = z
  .object({
    ids: z
      .array(z.string().regex(/^[a-f0-9]{24}$/i))
      .max(200)
      .optional(),
    all: z.boolean().optional(),
    workspaceId: z
      .string()
      .regex(/^[a-f0-9]{24}$/i)
      .optional(),
  })
  .refine((v) => v.all || v.ids?.length, { error: 'Give ids or all: true' });

export const notificationQuerySchema = z.object({
  workspaceId: z
    .string()
    .regex(/^[a-f0-9]{24}$/i)
    .optional(),
  unread: z.enum(['true', 'false']).optional(),
  before: z.iso.datetime({ offset: true }).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional().default(30),
});

// ---------------------------------------------------------------- @mentions
//
// A mention is stored in the comment body as a token, `<@userId>`, so renaming someone never
// breaks old comments. The apps show "@Name" while you type and turn it into tokens on send.

const TOKEN = /<@([a-f0-9]{24})>/gi;

/** Unique user ids mentioned in a comment body, in order of first appearance. */
export function mentionIds(body = '') {
  return [...new Set([...body.matchAll(TOKEN)].map((m) => m[1].toLowerCase()))];
}

/**
 * Split a body into text and mention parts for rendering:
 * "Hi <@id>!" → [{ text: 'Hi ' }, { mention: 'id' }, { text: '!' }]
 */
export function splitMentions(body = '') {
  const parts = [];
  let last = 0;
  for (const m of body.matchAll(TOKEN)) {
    if (m.index > last) parts.push({ text: body.slice(last, m.index) });
    parts.push({ mention: m[1].toLowerCase() });
    last = m.index + m[0].length;
  }
  if (last < body.length) parts.push({ text: body.slice(last) });
  return parts;
}

/** Tokens → "@Name" text, for previews, push messages and editing. `nameOf(id)` may return null. */
export function mentionsToText(body = '', nameOf = () => null) {
  return body.replace(TOKEN, (_, id) => `@${nameOf(id.toLowerCase()) ?? 'someone'}`);
}

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * "@Name" text → tokens, for the people picked in the composer (`[{ id, name }]`). Longer names
 * go first so "@Ida Berg" wins over "@Ida". A name only counts when it isn't followed by more
 * letters, so "@Idabella" is left alone.
 */
export function textToMentions(text = '', people = []) {
  return [...people]
    .sort((a, b) => b.name.length - a.name.length)
    .reduce(
      (out, p) =>
        out.replace(new RegExp(`@${escapeRegex(p.name)}(?![\\p{L}\\p{N}])`, 'gu'), `<@${p.id}>`),
      text,
    );
}

/**
 * The "@query" being typed just before the cursor, or null. Used to open the member picker.
 * "Thanks @id" with the cursor at the end → { start: 7, query: 'id' }
 */
export function mentionAtCursor(text = '', cursor = text.length) {
  const before = text.slice(0, cursor);
  const match = /(^|\s)@([\p{L}\p{N}._-]{0,30})$/u.exec(before);
  if (!match) return null;
  return { start: before.length - match[2].length - 1, query: match[2] };
}

/** People whose name or any word in it starts with `query` (case-insensitive). */
export function filterMentionable(people = [], query = '', limit = 6) {
  const q = query.toLowerCase();
  return people
    .filter(
      (p) =>
        !q ||
        p.name
          .toLowerCase()
          .split(/\s+/)
          .some((w) => w.startsWith(q)),
    )
    .slice(0, limit);
}
