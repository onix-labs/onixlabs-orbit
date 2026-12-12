import { describe, expect, it } from 'vitest';

import { buildEventSearchQuery } from './build-event-search-query';

describe('buildEventSearchQuery', (): void => {
  it('asks for every word, each as the start of a word', (): void => {
    expect(buildEventSearchQuery('Dent smile')).toBe('"Dent"* "smile"*');
  });

  it('keeps letters from any language and drops punctuation', (): void => {
    expect(buildEventSearchQuery('Zoë, café!')).toBe('"Zoë"* "café"*');
  });

  it('answers undefined when nothing was typed but punctuation', (): void => {
    expect(buildEventSearchQuery(' -- "" * ')).toBeUndefined();
  });

  it('cannot be given FTS5 syntax', (): void => {
    expect(buildEventSearchQuery('title:x NEAR(a b) OR "c')).toBe('"title"* "x"* "NEAR"* "a"* "b"* "OR"* "c"*');
  });
});
