import type { BrowserState } from '@shared/browser/browser-state';
import type { FindResult } from '@shared/browser/find-result';
import type { TabId } from '@shared/browser/tab-id';

import type { PageContextMenuRequest } from './page-context-menu-request';

/**
 * Receives what happens in a window's tabs.
 */
export abstract class TabEvents {
  public abstract changed(state: BrowserState): void;

  public abstract found(result: FindResult): void;

  public abstract contextMenuRequested(tabId: TabId, request: PageContextMenuRequest): void;

  /** The pointer moved onto a link in the tab showing (its address) or off one (`''`). */
  public abstract targetUrlChanged(url: string): void;

  /** The tab showing went full screen. */
  public abstract fullScreenEntered(): void;
}
