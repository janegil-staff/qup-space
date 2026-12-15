// packages/shared/src/moderation.js
// Reporting content and blocking people (App Store guideline 1.2).
import { z } from 'zod';

const objectId = z.string().regex(/^[a-f0-9]{24}$/i, { error: 'Invalid id' });

/** Why something is reported. Keys are stored; labels are shown in the apps. */
export const REPORT_REASONS = Object.freeze({
  spam: 'Spam',
  harassment: 'Harassment or bullying',
  hate: 'Hate speech',
  sexual: 'Sexual content',
  violence: 'Violence or threats',
  other: 'Something else',
});

/** What can be reported: a comment, or a person in the workspace. */
export const REPORT_TARGETS = Object.freeze(['comment', 'user']);

export const reportSchema = z.object({
  targetType: z.enum(REPORT_TARGETS),
  targetId: objectId,
  reason: z.enum(Object.keys(REPORT_REASONS)),
  details: z.string().trim().max(1000).optional(),
});

export const blockUserSchema = z.object({ userId: objectId });
