// packages/shared/tests/mentions.test.js
import { describe, expect, it } from 'vitest';
import {
  filterMentionable,
  mentionAtCursor,
  mentionIds,
  mentionsToText,
  splitMentions,
  textToMentions,
} from '../src/index.js';

const ida = { id: 'a'.repeat(24), name: 'Ida Berg' };
const idun = { id: 'b'.repeat(24), name: 'Idun' };
const jonas = { id: 'c'.repeat(24), name: 'Jonas Lie' };
const names = { [ida.id]: ida.name, [idun.id]: idun.name, [jonas.id]: jonas.name };
const nameOf = (id) => names[id] ?? null;

describe('mention tokens', () => {
  it('finds unique mentioned ids in order', () => {
    expect(mentionIds(`<@${jonas.id}> and <@${ida.id}>, again <@${jonas.id}>`)).toEqual([
      jonas.id,
      ida.id,
    ]);
    expect(mentionIds('no mentions, just an @ sign')).toEqual([]);
  });

  it('splits a body into text and mentions', () => {
    expect(splitMentions(`Hi <@${ida.id}>!`)).toEqual([
      { text: 'Hi ' },
      { mention: ida.id },
      { text: '!' },
    ]);
    expect(splitMentions('plain')).toEqual([{ text: 'plain' }]);
    expect(splitMentions('')).toEqual([]);
  });

  it('turns tokens into @names, and unknown people into @someone', () => {
    expect(mentionsToText(`Ask <@${ida.id}> or <@${'d'.repeat(24)}>`, nameOf)).toBe(
      'Ask @Ida Berg or @someone',
    );
  });

  it('turns @names back into tokens for the people that were picked', () => {
    const text = 'Thanks @Ida Berg, and @Idun too. Not @Idabella.';
    expect(textToMentions(text, [idun, ida])).toBe(
      `Thanks <@${ida.id}>, and <@${idun.id}> too. Not @Idabella.`,
    );
  });

  it('round-trips for editing', () => {
    const body = `Ping <@${jonas.id}> about it`;
    expect(textToMentions(mentionsToText(body, nameOf), [jonas])).toBe(body);
  });
});

describe('typing a mention', () => {
  it('finds the @query before the cursor', () => {
    expect(mentionAtCursor('Thanks @id')).toEqual({ start: 7, query: 'id' });
    expect(mentionAtCursor('@')).toEqual({ start: 0, query: '' });
    expect(mentionAtCursor('Hei @Øy')).toEqual({ start: 4, query: 'Øy' });
  });

  it('ignores emails and finished mentions', () => {
    expect(mentionAtCursor('mail me at ida@qup.no')).toBeNull();
    expect(mentionAtCursor('Thanks @Ida ')).toBeNull();
    expect(mentionAtCursor('Thanks @id and more', 10)).toEqual({ start: 7, query: 'id' });
  });

  it('suggests people by any word in their name', () => {
    const people = [ida, idun, jonas];
    expect(filterMentionable(people, 'id').map((p) => p.name)).toEqual(['Ida Berg', 'Idun']);
    expect(filterMentionable(people, 'lie').map((p) => p.name)).toEqual(['Jonas Lie']);
    expect(filterMentionable(people, '')).toHaveLength(3);
  });
});
