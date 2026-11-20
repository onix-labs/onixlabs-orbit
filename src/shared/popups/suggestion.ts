import type { SuggestionKind } from './suggestion-kind';

/**
 * One line under the address bar.
 */
export interface Suggestion {
  readonly kind: SuggestionKind;
  readonly title: string;
  /** The address to open; for a search, the search results page. */
  readonly url: string;
}
