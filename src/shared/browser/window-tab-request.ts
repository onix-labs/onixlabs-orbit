import type { TabId } from './tab-id';

/**
 * A tab in one of the user's windows.
 */
export interface WindowTabRequest {
  /** The window, by the id of the window's own page, as tab search listed it. */
  readonly windowId: number;
  readonly tabId: TabId;
}
