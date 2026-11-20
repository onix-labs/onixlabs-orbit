import type { TabId } from './tab-id';
import type { TabState } from './tab-state';
import type { WindowLock } from './window-lock';

/**
 * A window's tabs, in strip order (pinned tabs first), which one is showing, and what kind of
 * window it is.
 */
export interface BrowserState {
  readonly tabs: ReadonlyArray<TabState>;
  readonly activeTabId: TabId | undefined;
  /** Private windows keep nothing: no history, no cookies after they close, never restored. */
  readonly isPrivate: boolean;
  readonly lock: WindowLock;
  readonly canReopenClosedTab: boolean;
}
