import type { TabId } from './tab-id';

/**
 * A request to find text in a tab's page.
 */
export interface FindRequest {
  readonly tabId: TabId;
  readonly text: string;
  /** Searches downwards when true, upwards when false. */
  readonly forward: boolean;
  /** Moves to the next match of the same text rather than starting again. */
  readonly findNext: boolean;
}
