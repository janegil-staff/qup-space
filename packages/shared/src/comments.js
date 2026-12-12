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
