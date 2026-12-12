import { describe, expect, it } from 'vitest';

import type { ListSuggestion } from './list-suggestion';
import { suggestLists } from './suggest-lists';

const lists: ReadonlyArray<string> = ['Work', 'Shopping', 'Shopping list', 'Family'];

function names(suggestions: ReadonlyArray<ListSuggestion>): ReadonlyArray<string> {
  return suggestions.map((suggestion: ListSuggestion): string => suggestion.name);
}

describe('suggestLists', (): void => {
  it('offers every list after a bare slash', (): void => {
    expect(names(suggestLists('Buy milk /', lists))).toEqual(lists);
  });

  it('offers the lists whose names start with what follows the slash', (): void => {
    const suggestions: ReadonlyArray<ListSuggestion> = suggestLists('Buy milk /sho', lists);
    expect(names(suggestions)).toEqual(['Shopping', 'Shopping list']);
    expect(suggestions[1]?.text).toBe('Buy milk /Shopping list ');
  });

  it('goes on offering longer names across a space, and stops once a name is whole', (): void => {
    expect(names(suggestLists('Eggs /Shopping ', lists))).toEqual(['Shopping list']);
    expect(names(suggestLists('Eggs /Work ', lists))).toEqual([]);
    expect(names(suggestLists('Eggs /Work tomorrow', lists))).toEqual([]);
  });

  it('offers nothing without a slash starting a word', (): void => {
    expect(suggestLists('Read 1/', lists)).toEqual([]);
    expect(suggestLists('Buy milk', lists)).toEqual([]);
  });
});
