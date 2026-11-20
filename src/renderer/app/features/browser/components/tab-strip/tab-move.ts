import type { TabId } from '@shared/browser/tab-id';

/**
 * A tab dragged to another place in the strip.
 */
export interface TabMove {
  readonly tabId: TabId;
  readonly index: number;
}
