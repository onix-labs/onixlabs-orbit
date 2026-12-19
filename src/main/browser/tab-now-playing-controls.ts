import type { TabId } from '@shared/browser/tab-id';
import type { PageMediaAction } from '@shared/media/page-media-action';

import { NowPlayingControls } from '../media/now-playing-controls';
import type { ElectronPageView } from './electron-page-view';
import type { BrowserWindowController } from './window/browser-window-controller';

/** Finds the window whose tab shows a page, wherever the tab has moved since. */
export type TabWindowFinder = (contentsId: number) => BrowserWindowController | undefined;

/**
 * {@link NowPlayingControls} for a tab's page. Muting goes through the tab, so its speaker shows
 * it; going to the page shows the tab, in whichever window holds it now.
 */
export class TabNowPlayingControls extends NowPlayingControls {
  public constructor(
    private readonly view: ElectronPageView,
    private readonly windowOf: TabWindowFinder,
  ) {
    super();
  }

  public send(action: PageMediaAction): void {
    this.view.sendMediaCommand(action);
  }

  public isMuted(): boolean {
    return this.view.isMuted();
  }

  public setMuted(isMuted: boolean): void {
    const controller: BrowserWindowController | undefined = this.windowOf(this.view.contentsId);
    const tabId: TabId | undefined = controller?.tabs.tabForContents(this.view.contentsId);
    if (controller !== undefined && tabId !== undefined) {
      controller.tabs.setMuted(tabId, isMuted);
    } else {
      this.view.setMuted(isMuted);
    }
  }

  public show(_windowId: number): void {
    const controller: BrowserWindowController | undefined = this.windowOf(this.view.contentsId);
    const tabId: TabId | undefined = controller?.tabs.tabForContents(this.view.contentsId);
    if (controller !== undefined && tabId !== undefined) {
      controller.showTab(tabId);
    }
  }
}
