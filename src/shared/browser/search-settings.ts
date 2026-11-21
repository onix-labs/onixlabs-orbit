import type { SearchEngine } from './search-engine';

/**
 * How the browser searches: the engine the address bar, the page menu's "Search for" and the
 * assistant's `browser.search-web` use, and whether the address bar asks for search suggestions as
 * the user types. Kept in the browser's own table, not in the app-wide settings.
 */
export interface SearchSettings {
  readonly engine: SearchEngine;
  /** The custom search page, with `%s` where the words go; used when `engine` is custom. */
  readonly customUrl: string;
  /**
   * Send what is typed in the address bar to the search engine for suggestions (engines that have
   * them; see `suggestionEndpoints`). Bookmarks and history are suggested either way.
   */
  readonly suggestionsEnabled: boolean;
}
