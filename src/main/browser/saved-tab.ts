import type { TabHistory } from './tab-history';

/**
 * A tab as a session keeps it.
 */
export interface SavedTab {
  readonly url: string;
  readonly title: string;
  readonly isPinned: boolean;
  /** Its back and forward list. */
  readonly history?: TabHistory | undefined;
}
