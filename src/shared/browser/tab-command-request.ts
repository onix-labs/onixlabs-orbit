import type { TabCommand } from './tab-command';
import type { TabId } from './tab-id';

/**
 * A request to run a navigation command in one tab.
 */
export interface TabCommandRequest {
  readonly tabId: TabId;
  readonly command: TabCommand;
}
