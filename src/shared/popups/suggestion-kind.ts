/**
 * Where an address bar suggestion came from.
 */
export enum SuggestionKind {
  /** Go straight to what was typed, as an address. */
  Address = 'address',
  /** Search for what was typed, or for a phrase the search engine suggested. */
  Search = 'search',
  History = 'history',
  Bookmark = 'bookmark',
}
