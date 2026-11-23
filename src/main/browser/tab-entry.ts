import type { TabState } from '@shared/browser/tab-state';

import type { PageView } from './page-view';
import type { TabHistory } from './tab-history';

/**
 * A tab the tab manager holds: its page and what was last reported about it.
 */
export interface TabEntry {
  /** Its page; a new one when the tab wakes from sleep. */
  view: PageView;
  state: TabState;
  /** An address restored from the last session, loaded the first time the tab is shown. */
  pendingUrl: string | undefined;
  /** The back and forward list to load with it, for a restored or sleeping tab. */
  pendingHistory: TabHistory | undefined;
  /** When the tab was last showing, for putting tabs not looked at to sleep. */
  lastShownAt: number;
  /** The page holds something sleep would lose: text typed into it, or a camera, microphone or screen in use. */
  isBusy: boolean;
  /** The address last written to the history, so a page is recorded once per visit. */
  recordedUrl: string | undefined;
}
