import type { SearchEntry } from './search-entry';

/**
 * The events a search found to come, or those that have been.
 */
export interface SearchSection {
  readonly key: string;
  readonly heading: string;
  readonly entries: ReadonlyArray<SearchEntry>;
}
