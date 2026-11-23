import type { BookmarkNode } from '@shared/browser/bookmark-node';
import type { SearchSettings } from '@shared/browser/search-settings';
import type { SearchShortcut } from '@shared/browser/search-shortcut';
import { searchUrlOf } from '@shared/browser/search-url-of';
import type { Suggestion } from '@shared/popups/suggestion';

import type { BookmarkStore } from '../bookmarks/bookmark-store';
import { flattenBookmarks } from '../bookmarks/flatten-bookmarks';
import type { HistoryStore } from '../history/history-store';
import type { VisitedPage } from '../history/visited-page';
import type { BookmarkMatch } from './bookmark-match';
import { rankSuggestions } from './rank-suggestions';
import type { SearchSuggestionSource } from './search-suggestion-source';

/**
 * Suggests what the user may be typing in the address bar, from bookmarks, history and the search
 * engine. A private window gets bookmarks only: nothing it types leaves the computer, and its
 * suggestions never show what ordinary windows visited. With search suggestions turned off, nothing
 * typed leaves the computer from an ordinary window either.
 */
export class SuggestionService {
  public constructor(
    private readonly history: HistoryStore,
    private readonly bookmarks: BookmarkStore,
    private readonly search: SearchSuggestionSource,
    private readonly settings: () => SearchSettings,
    private readonly shortcuts: () => ReadonlyArray<SearchShortcut> = (): ReadonlyArray<SearchShortcut> => [],
  ) {}

  public async suggest(input: string, isPrivate: boolean): Promise<ReadonlyArray<Suggestion>> {
    const text: string = input.trim();
    if (text === '') {
      return [];
    }
    const needle: string = text.toLowerCase();
    const bookmarks: ReadonlyArray<BookmarkMatch> = flattenBookmarks(this.bookmarks.bookmarks).flatMap(
      (node: BookmarkNode): Array<BookmarkMatch> =>
        node.url !== undefined && (node.title.toLowerCase().includes(needle) || node.url.toLowerCase().includes(needle))
          ? [{ title: node.title, url: node.url }]
          : [],
    );
    const settings: SearchSettings = this.settings();
    const [history, phrases]: [ReadonlyArray<VisitedPage>, ReadonlyArray<string>] = isPrivate
      ? [[], []]
      : await Promise.all([
          this.history.mostVisited(text, 5),
          settings.suggestionsEnabled ? this.search.suggest(text) : Promise.resolve([]),
        ]);
    return rankSuggestions(input, searchUrlOf(settings), { bookmarks, history, phrases }, this.shortcuts());
  }
}
