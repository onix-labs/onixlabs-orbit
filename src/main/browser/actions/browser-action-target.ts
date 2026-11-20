import type { TabId } from '@shared/browser/tab-id';
import type { TabState } from '@shared/browser/tab-state';

import type { BrowserTabSummary } from './browser-tab-summary';

/**
 * What the browser's actions work on: the ordinary windows' tabs. Private windows are never shown to
 * agents.
 */
export abstract class BrowserActionTarget {
  public abstract listTabs(): ReadonlyArray<BrowserTabSummary>;

  public abstract findTab(tabId: TabId): TabState | undefined;

  /** Opens a tab in the window used last, opening a window first if there is none. */
  public abstract openTab(url: string): Promise<TabId | undefined>;

  public abstract closeTab(tabId: TabId): boolean;

  /** The page's web contents, for reading its text. */
  public abstract contentsOf(tabId: TabId): number | undefined;
}
