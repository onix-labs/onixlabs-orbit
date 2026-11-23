import type { TabHistory } from './tab-history';

/**
 * A tab that was closed, kept so it can be opened again.
 */
export interface ClosedTab {
  readonly url: string;
  readonly title: string;
  readonly index: number;
  readonly isPinned: boolean;
  /** Its back and forward list. */
  readonly history?: TabHistory | undefined;
}
