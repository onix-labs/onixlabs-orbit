import type { TabId } from './tab-id';

/**
 * A request to move a tab to another place in the strip.
 */
export interface MoveTabRequest {
  readonly tabId: TabId;
  readonly index: number;
}
