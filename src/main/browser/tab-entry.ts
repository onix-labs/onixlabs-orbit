import type { TabState } from '@shared/browser/tab-state';

import type { PageView } from './page-view';

/**
 * A tab the tab manager holds: its page and what was last reported about it.
 */
export interface TabEntry {
  readonly view: PageView;
  state: TabState;
  /** An address restored from the last session, loaded the first time the tab is shown. */
  pendingUrl: string | undefined;
  /** The address last written to the history, so a page is recorded once per visit. */
  recordedUrl: string | undefined;
}
