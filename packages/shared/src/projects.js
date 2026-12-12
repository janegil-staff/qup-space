// packages/shared/src/projects.js
import { z } from 'zod';

export const STATUS_CATEGORIES = Object.freeze(['todo', 'in_progress', 'done', 'canceled']);
export const PRIORITIES = Object.freeze(['none', 'low', 'medium', 'high', 'urgent']);

/** Columns every new project starts with. */
export const DEFAULT_STATUSES = Object.freeze([
  { id: 'backlog', name: 'Backlog', category: 'todo', color: '#94a3b8' },
  { id: 'todo', name: 'To do', category: 'todo', color: '#64748b' },
  { id: 'in_progress', name: 'In progress', category: 'in_progress', color: '#f59e0b' },
  { id: 'in_review', name: 'In review', category: 'in_progress', color: '#8b5cf6' },
  { id: 'done', name: 'Done', category: 'done', color: '#22c55e' },
]);

export const PROJECT_COLORS = Object.freeze([
  '#4f46e5',
  '#0ea5e9',
  '#14b8a6',
  '#22c55e',
  '#eab308',
  '#f97316',
  '#ef4444',
  '#ec4899',
  '#8b5cf6',
  '#64748b',
]);

const objectId = (label) =>
  z
    .string({ error: `${label} is required` })
    .regex(/^[a-f0-9]{24}$/i, { error: `Invalid ${label}` });

const hexColor = z.string().regex(/^#[0-9a-f]{6}$/i, { error: 'Colour must look like #4f46e5' });

// ---------------------------------------------------------------- projects

export const projectKeySchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z][A-Z0-9]{1,5}$/, {
    error: 'Key must be 2–6 letters or digits, starting with a letter',
  });

const projectName = z
  .string({ error: 'Name is required' })
  .trim()
  .min(1, { error: 'Name is required' })
  .max(80, { error: 'Name must be at most 80 characters' });

const projectDescription = z.string().trim().max(2000, { error: 'Description is too long' });

export const createProjectSchema = z.object({
  name: projectName,
  key: projectKeySchema.optional(),
  description: projectDescription.optional().default(''),
  color: hexColor.optional(),
});

export const updateProjectSchema = z.object({
  name: projectName.optional(),
  description: projectDescription.optional(),
  color: hexColor.optional(),
  archived: z.boolean().optional(),
});

export const statusSchema = z.object({
  id: z
    .string()
    .trim()
    .regex(/^[a-z0-9_-]{1,40}$/, { error: 'Status id must be lowercase letters, digits, - or _' })
    .optional(),
  name: z.string().trim().min(1, { error: 'Status name is required' }).max(40),
  category: z.enum(STATUS_CATEGORIES, {
    error: 'Category must be todo, in_progress, done or canceled',
  }),
  color: hexColor.optional(),
});

export const updateStatusesSchema = z.object({
  statuses: z
    .array(statusSchema)
    .min(1, { error: 'A project needs at least one status' })
    .max(20, { error: 'At most 20 statuses' })
    .refine((list) => list.some((s) => s.category === 'done'), {
      error: 'At least one status must be in the done category',
    }),
});

// ---------------------------------------------------------------- tasks

const taskTitle = z
  .string({ error: 'Title is required' })
  .trim()
  .min(1, { error: 'Title is required' })
  .max(200, { error: 'Title must be at most 200 characters' });

const taskDescription = z.string().max(20000, { error: 'Description is too long' });

const labels = z
  .array(z.string().trim().min(1).max(30))
  .max(10, { error: 'At most 10 labels' })
  .transform((list) => [...new Set(list)]);

const assignees = z
  .array(objectId('user id'))
  .max(10, { error: 'At most 10 assignees' })
  .transform((list) => [...new Set(list)]);

// ISO date or datetime string, or null to clear.
const dateOrNull = z.union([z.iso.date(), z.iso.datetime({ offset: true }), z.null()], {
  error: 'Use a date like 2026-12-24',
});

export const createTaskSchema = z.object({
  title: taskTitle,
  description: taskDescription.optional().default(''),
  status: z.string().trim().min(1).optional(),
  priority: z.enum(PRIORITIES).optional().default('none'),
  assignees: assignees.optional().default([]),
  labels: labels.optional().default([]),
  dueDate: dateOrNull.optional(),
  parentId: objectId('parent task id').optional(),
});

export const updateTaskSchema = z.object({
  title: taskTitle.optional(),
  description: taskDescription.optional(),
  status: z.string().trim().min(1).optional(),
  priority: z.enum(PRIORITIES).optional(),
  assignees: assignees.optional(),
  labels: labels.optional(),
  dueDate: dateOrNull.optional(),
});

/** Move a task to `status`, between the task above it (`afterId`) and below it (`beforeId`). */
export const moveTaskSchema = z.object({
  status: z.string().trim().min(1, { error: 'Status is required' }),
  afterId: objectId('task id').nullable().optional(),
  beforeId: objectId('task id').nullable().optional(),
});

export const taskQuerySchema = z.object({
  status: z.string().trim().min(1).optional(),
  assignee: z.union([z.literal('me'), objectId('assignee')]).optional(),
  priority: z.enum(PRIORITIES).optional(),
  label: z.string().trim().min(1).optional(),
  q: z.string().trim().min(1).max(100).optional(),
  parentId: z.union([z.literal('none'), objectId('parent task id')]).optional(),
});
