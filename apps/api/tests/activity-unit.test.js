// apps/api/tests/activity-unit.test.js
import { describe, expect, it } from 'vitest';
import { diffTask } from '../src/services/activity.js';

const base = {
  title: 'Hero',
  status: 'todo',
  priority: 'none',
  assignees: ['a'],
  dueDate: null,
  labels: ['ui'],
  description: '',
};
const names = { todo: 'To do', done: 'Done' };

describe('diffTask', () => {
  it('finds nothing when nothing changed', () => {
    expect(diffTask(base, { ...base })).toEqual([]);
  });

  it('describes each kind of change', () => {
    const after = {
      title: 'Hero v2',
      status: 'done',
      priority: 'high',
      assignees: ['b'],
      dueDate: new Date('2026-12-24T00:00:00Z'),
      labels: ['ui', 'web'],
      description: 'More detail',
    };
    expect(diffTask(base, after, (id) => names[id])).toEqual([
      { type: 'title', data: { from: 'Hero', to: 'Hero v2' } },
      { type: 'status', data: { from: 'To do', to: 'Done' } },
      { type: 'priority', data: { from: 'none', to: 'high' } },
      { type: 'due', data: { from: null, to: '2026-12-24' } },
      { type: 'assignees', data: { added: ['b'], removed: ['a'] } },
      { type: 'labels', data: { from: ['ui'], to: ['ui', 'web'] } },
      { type: 'description', data: {} },
    ]);
  });

  it('compares due dates by day, not time', () => {
    const a = { ...base, dueDate: new Date('2026-12-24T00:00:00Z') };
    const b = { ...base, dueDate: '2026-12-24T00:00:00.000Z' };
    expect(diffTask(a, b)).toEqual([]);
  });
});
