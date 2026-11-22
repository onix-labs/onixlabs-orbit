import type { BrowserState } from '@shared/browser/browser-state';
import type { FindResult } from '@shared/browser/find-result';
import type { TabId } from '@shared/browser/tab-id';

import type { PageContextMenuRequest } from '../page-context-menu-request';
import { TabEvents } from '../tab-events';
import type { BrowserWindowController } from './browser-window-controller';
import type { ShellEvents } from './shell-events';

/**
 * Passes a window's tab events to its page, and its page menus to its controller. The controller is
 * made after its tab manager, so it is handed over once it exists.
 */
export class ControllerTabEvents extends TabEvents {
  public controller: BrowserWindowController | undefined = undefined;

  public constructor(
    private readonly shell: ShellEvents,
    private readonly onChanged: (state: BrowserState) => void,
  ) {
    super();
  }

  public changed(state: BrowserState): void {
    this.shell.stateChanged(state);
    this.onChanged(state);
  }

  public found(result: FindResult): void {
    this.shell.found(result);
  }

  public contextMenuRequested(tabId: TabId, request: PageContextMenuRequest): void {
    void this.controller?.showPageMenu(tabId, request);
  }

  public fullScreenEntered(): void {
    void this.controller?.explainFullScreen();
  }

  public targetUrlChanged(url: string): void {
    this.controller?.showLinkPreview(url);
  }
}
