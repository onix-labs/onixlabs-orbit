import type { TabId } from './tab-id';

/**
 * A request about one tab.
 */
export interface TabRequest {
  readonly tabId: TabId;
}
