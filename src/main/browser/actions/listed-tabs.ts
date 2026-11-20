import type { BrowserTabSummary } from './browser-tab-summary';

/**
 * Every tab in the ordinary browser windows.
 */
export interface ListedTabs {
  readonly tabs: ReadonlyArray<BrowserTabSummary>;
}
