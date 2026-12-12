// packages/shared/tests/projects.test.js
import { describe, expect, it } from 'vitest';
import {
  createProjectSchema,
  createTaskSchema,
  fieldErrors,
  moveTaskSchema,
  taskQuerySchema,
  updateStatusesSchema,
  updateTaskSchema,
} from '../src/index.js';

describe('project schemas', () => {
  it('uppercases keys and validates them', () => {
    expect(createProjectSchema.parse({ name: 'Website', key: 'web' })).toMatchObject({
      key: 'WEB',
    });
    expect(createProjectSchema.safeParse({ name: 'W', key: '1AB' }).success).toBe(false);
    expect(createProjectSchema.safeParse({ name: 'W', key: 'A' }).success).toBe(false);
  });

  it('needs a done status', () => {
    const result = updateStatusesSchema.safeParse({
      statuses: [{ name: 'Open', category: 'todo' }],
    });
    expect(result.success).toBe(false);
    expect(fieldErrors(result.error).statuses).toMatch(/done category/);
  });
});

describe('task schemas', () => {
  it('applies defaults and dedupes labels and assignees', () => {
    const id = '507f1f77bcf86cd799439011';
    const data = createTaskSchema.parse({
      title: '  Ship it ',
      labels: ['bug', 'bug', 'ui'],
      assignees: [id, id],
    });
    expect(data).toEqual({
      title: 'Ship it',
      description: '',
      priority: 'none',
      labels: ['bug', 'ui'],
      assignees: [id],
    });
  });

  it('accepts dates, datetimes and null for dueDate', () => {
    expect(updateTaskSchema.safeParse({ dueDate: '2026-12-24' }).success).toBe(true);
    expect(updateTaskSchema.safeParse({ dueDate: '2026-12-24T10:00:00Z' }).success).toBe(true);
    expect(updateTaskSchema.safeParse({ dueDate: null }).success).toBe(true);
    expect(updateTaskSchema.safeParse({ dueDate: 'tomorrow' }).success).toBe(false);
  });

  it('validates moves and queries', () => {
    expect(moveTaskSchema.safeParse({ status: 'done', afterId: null }).success).toBe(true);
    expect(moveTaskSchema.safeParse({ status: 'done', afterId: 'x' }).success).toBe(false);
    expect(taskQuerySchema.parse({ assignee: 'me' })).toEqual({ assignee: 'me' });
    expect(taskQuerySchema.safeParse({ priority: 'extreme' }).success).toBe(false);
  });
});
