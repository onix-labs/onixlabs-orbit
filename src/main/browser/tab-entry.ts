import type { TabState } from '@shared/browser/tab-state';

import type { PageView } from './page-view';

/**
 * A tab the tab manager holds: its page and what was last reported about it.
 */
export interface TabEntry {
  readonly view: PageView;
  state: TabState;
}
