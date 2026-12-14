// packages/shared/tests/search.test.js
import { describe, expect, it } from 'vitest';
import { SEARCH_DEFAULT_LIMIT, parseTaskKey, searchQuerySchema } from '../src/index.js';

describe('searchQuerySchema', () => {
  it('trims the query and applies the default limit', () => {
    expect(searchQuerySchema.parse({ q: '  pricing ' })).toEqual({
      q: 'pricing',
      limit: SEARCH_DEFAULT_LIMIT,
    });
  });

  it('coerces the limit from a query string', () => {
    expect(searchQuerySchema.parse({ q: 'x', limit: '12' }).limit).toBe(12);
  });

  it('rejects empty, too long and out-of-range input', () => {
    expect(searchQuerySchema.safeParse({ q: '   ' }).success).toBe(false);
    expect(searchQuerySchema.safeParse({}).success).toBe(false);
    expect(searchQuerySchema.safeParse({ q: 'a'.repeat(101) }).success).toBe(false);
    expect(searchQuerySchema.safeParse({ q: 'a', limit: '0' }).success).toBe(false);
    expect(searchQuerySchema.safeParse({ q: 'a', limit: '21' }).success).toBe(false);
  });
});

describe('parseTaskKey', () => {
  it('reads task keys written in different ways', () => {
    expect(parseTaskKey('WEB-24')).toEqual({ key: 'WEB', number: 24 });
    expect(parseTaskKey('web-24')).toEqual({ key: 'WEB', number: 24 });
    expect(parseTaskKey(' web 24 ')).toEqual({ key: 'WEB', number: 24 });
    expect(parseTaskKey('web24')).toEqual({ key: 'WEB', number: 24 });
  });

  it('keeps digits that belong to the project key', () => {
    expect(parseTaskKey('QW2-5')).toEqual({ key: 'QW2', number: 5 });
  });

  it('returns null for text that is not a key', () => {
    expect(parseTaskKey('pricing page')).toBeNull();
    expect(parseTaskKey('WEB')).toBeNull();
    expect(parseTaskKey('24')).toBeNull();
    expect(parseTaskKey('')).toBeNull();
    expect(parseTaskKey(undefined)).toBeNull();
  });
});
