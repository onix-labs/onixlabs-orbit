import type { TabId } from './tab-id';
import type { TabState } from './tab-state';

/**
 * A window's tabs, in strip order, and which one is showing.
 */
export interface BrowserState {
  readonly tabs: ReadonlyArray<TabState>;
  readonly activeTabId: TabId | undefined;
}
