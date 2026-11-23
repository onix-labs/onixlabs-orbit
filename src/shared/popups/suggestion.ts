import type { TabId } from '../browser/tab-id';
import type { SuggestionKind } from './suggestion-kind';

/**
 * One line under the address bar.
 */
export interface Suggestion {
  readonly kind: SuggestionKind;
  readonly title: string;
  /** The address to open; for a search, the search results page. */
  readonly url: string;
  /** For the first line: what the address bar fills in as the user types (`git` → `github.com`). */
  readonly inline?: string | undefined;
  /** For an address already open in a tab of the window: that tab, to switch to. */
  readonly tabId?: TabId | undefined;
}
