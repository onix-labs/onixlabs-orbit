import type { BrowserState } from '@shared/browser/browser-state';
import type { FindResult } from '@shared/browser/find-result';
import type { TabId } from '@shared/browser/tab-id';

import type { PageContextMenuRequest } from '../page-context-menu-request';
import { TabEvents } from '../tab-events';

/**
 * {@link TabEvents} that keeps everything it is told, for tests.
 */
export class RecordingTabEvents extends TabEvents {
  public readonly states: Array<BrowserState> = [];
  public readonly findResults: Array<FindResult> = [];
  public readonly menus: Array<PageContextMenuRequest> = [];
  public readonly targetUrls: Array<string> = [];
  public fullScreens: number = 0;

  public fullScreenEntered(): void {
    this.fullScreens++;
  }

  public changed(state: BrowserState): void {
    this.states.push(state);
  }

  public found(result: FindResult): void {
    this.findResults.push(result);
  }

  public contextMenuRequested(_tabId: TabId, request: PageContextMenuRequest): void {
    this.menus.push(request);
  }

  public targetUrlChanged(url: string): void {
    this.targetUrls.push(url);
  }
}
