// apps/api/tests/search-unit.test.js
// Ranking for workspace search; no database needed.
import { describe, expect, it } from 'vitest';
import {
  containsPattern,
  rankPeople,
  rankProjects,
  rankTasks,
  textScore,
} from '../src/services/search.js';

const day = (n) => new Date(Date.UTC(2026, 11, n));
const task = (key, title, extra = {}) => ({
  key,
  title,
  description: '',
  completedAt: null,
  updatedAt: day(1),
  ...extra,
});

describe('textScore', () => {
  it('prefers exact, then prefix, then word start, then anywhere', () => {
    expect(textScore('Pricing', 'pricing')).toBe(100);
    expect(textScore('Pricing page', 'pric')).toBe(80);
    expect(textScore('Write the pricing page', 'pric')).toBe(60);
    expect(textScore('Reprice plans', 'pric')).toBe(30);
    expect(textScore('Landing page', 'pric')).toBe(0);
  });

  it('treats Norwegian letters as letters', () => {
    expect(textScore('Søknad om støtte', 'støt')).toBe(60);
    expect(textScore('Årsmøte', 'års')).toBe(80);
  });

  it('handles empty input', () => {
    expect(textScore('', 'x')).toBe(0);
    expect(textScore('Title', '  ')).toBe(0);
  });
});

describe('containsPattern', () => {
  it('escapes regex characters so input is matched literally', () => {
    expect(containsPattern('a.b').test('axb')).toBe(false);
    expect(containsPattern('a.b').test('A.B')).toBe(true);
    expect(containsPattern('(c++)').test('learn (C++) today')).toBe(true);
  });
});

describe('rankTasks', () => {
  it('puts an exact key first, then title matches, then description matches', () => {
    const tasks = [
      task('WEB-3', 'Footer', { description: 'mention the pricing page' }),
      task('WEB-2', 'Pricing page'),
      task('WEB-24', 'Something else'),
    ];
    const ranked = rankTasks(tasks, 'web-24', { exactKey: 'WEB-24' }).map((t) => t.key);
    expect(ranked[0]).toBe('WEB-24');

    expect(rankTasks(tasks, 'pricing').map((t) => t.key)).toEqual(['WEB-2', 'WEB-3']);
  });

  it('ranks open tasks above finished ones with the same match', () => {
    const tasks = [
      task('A-1', 'Invoice template', { completedAt: day(2) }),
      task('A-2', 'Invoice template'),
    ];
    expect(rankTasks(tasks, 'invoice').map((t) => t.key)).toEqual(['A-2', 'A-1']);
  });

  it('breaks ties with the most recently updated', () => {
    const tasks = [
      task('A-1', 'Invoice', { updatedAt: day(1) }),
      task('A-2', 'Invoice', { updatedAt: day(5) }),
    ];
    expect(rankTasks(tasks, 'invoice').map((t) => t.key)).toEqual(['A-2', 'A-1']);
  });

  it('drops non-matches and respects the limit', () => {
    const tasks = Array.from({ length: 12 }, (_, i) => task(`A-${i}`, `Bug ${i}`));
    tasks.push(task('A-99', 'Unrelated'));
    const ranked = rankTasks(tasks, 'bug', { limit: 5 });
    expect(ranked).toHaveLength(5);
    expect(ranked.every((t) => t.title.startsWith('Bug'))).toBe(true);
  });
});

describe('rankProjects and rankPeople', () => {
  it('matches projects by name or key, active ones first', () => {
    const projects = [
      { name: 'Website (old)', key: 'WEBO', archivedAt: day(1) },
      { name: 'Website', key: 'WEB', archivedAt: null },
      { name: 'Mobile app', key: 'APP', archivedAt: null },
    ];
    expect(rankProjects(projects, 'web').map((p) => p.key)).toEqual(['WEB', 'WEBO']);
    expect(rankProjects(projects, 'app').map((p) => p.key)).toEqual(['APP']);
  });

  it('matches people by name or email', () => {
    const people = [
      { name: 'Ida Berg', email: 'ida@qup.no' },
      { name: 'Jonas Lie', email: 'jonas@qup.no' },
    ];
    expect(rankPeople(people, 'berg').map((p) => p.name)).toEqual(['Ida Berg']);
    expect(rankPeople(people, 'jonas@').map((p) => p.name)).toEqual(['Jonas Lie']);
    expect(rankPeople(people, 'qup')).toHaveLength(2);
  });
});
