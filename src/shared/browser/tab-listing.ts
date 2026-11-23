import type { TabId } from './tab-id';

/**
 * One tab of any of the user's windows, as tab search lists it.
 */
export interface TabListing {
  /** The window it is in, by the id of the window's own page. */
  readonly windowId: number;
  readonly tabId: TabId;
  readonly title: string;
  readonly url: string;
  readonly faviconUrl: string | undefined;
  /** Whether it is in the window that asked. */
  readonly isThisWindow: boolean;
}
