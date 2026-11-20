import type { TabId } from './tab-id';

/**
 * How many matches of the text being found a tab's page has, and which one is highlighted.
 */
export interface FindResult {
  readonly tabId: TabId;
  /** The highlighted match, counting from 1; 0 when there are none. */
  readonly activeMatch: number;
  readonly matches: number;
}
