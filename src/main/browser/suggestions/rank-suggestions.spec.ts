import { SuggestionKind } from '@shared/popups/suggestion-kind';
import type { Suggestion } from '@shared/popups/suggestion';
import { describe, expect, it } from 'vitest';

import { rankSuggestions } from './rank-suggestions';

const search: string = 'https://duckduckgo.com/?q=%s';

describe('rankSuggestions', (): void => {
  it('offers to search for words first, then bookmarks, history and phrases', (): void => {
    const ranked: ReadonlyArray<Suggestion> = rankSuggestions('orbit', search, {
      bookmarks: [{ title: 'Orbit docs', url: 'https://docs.orbit.example/' }],
      history: [{ url: 'https://orbit.example/', title: 'Orbit', visits: 3, lastVisitedAt: 1 }],
      phrases: ['orbit', 'orbit browser'],
    });
    expect(ranked.map((suggestion: Suggestion): SuggestionKind => suggestion.kind)).toEqual([
      SuggestionKind.Search,
      SuggestionKind.Bookmark,
      SuggestionKind.History,
      SuggestionKind.Search,
    ]);
    expect(ranked[3]).toEqual({
      kind: SuggestionKind.Search,
      title: 'orbit browser',
      url: 'https://duckduckgo.com/?q=orbit%20browser',
    });
  });

  it('offers to go to something that looks like an address', (): void => {
    expect(rankSuggestions('github.com', search, { bookmarks: [], history: [], phrases: [] })).toEqual([
      { kind: SuggestionKind.Address, title: 'https://github.com/', url: 'https://github.com/' },
    ]);
  });

  it('lists each address once', (): void => {
    const ranked: ReadonlyArray<Suggestion> = rankSuggestions('orbit.example', search, {
      bookmarks: [{ title: 'Orbit', url: 'https://orbit.example/' }],
      history: [{ url: 'https://orbit.example/', title: 'Orbit', visits: 1, lastVisitedAt: 1 }],
      phrases: [],
    });
    expect(ranked).toHaveLength(1);
  });

  it('suggests nothing for nothing', (): void => {
    expect(rankSuggestions('  ', search, { bookmarks: [], history: [], phrases: ['x'] })).toEqual([]);
  });
});
