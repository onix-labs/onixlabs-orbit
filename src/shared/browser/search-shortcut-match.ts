import type { SearchShortcut } from './search-shortcut';

/**
 * What a search shortcut typed in the address bar searches for, and where.
 */
export interface SearchShortcutMatch {
  readonly shortcut: SearchShortcut;
  readonly words: string;
  /** The site's search page for the words. */
  readonly url: string;
}
