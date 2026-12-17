import type { TabId } from '@shared/browser/tab-id';
import type { TabState } from '@shared/browser/tab-state';

import type { BrowserWindows } from '../browser-windows';
import type { BrowserWindowController } from '../window/browser-window-controller';
import { BrowserActionTarget } from './browser-action-target';
import type { BrowserTabSummary } from './browser-tab-summary';

/**
 * {@link BrowserActionTarget} over the private windows, for reading one tab by its id only: nothing
 * is listed, opened or closed through it.
 */
export class PrivateWindowsPageTarget extends BrowserActionTarget {
  public constructor(private readonly windows: BrowserWindows) {
    super();
  }

  public listTabs(): ReadonlyArray<BrowserTabSummary> {
    return [];
  }

  public findTab(tabId: TabId): TabState | undefined {
    return this.windowOf(tabId)?.tabs.tab(tabId);
  }

  public async openTab(_url: string): Promise<TabId | undefined> {
    return Promise.resolve(undefined);
  }

  public closeTab(_tabId: TabId): boolean {
    return false;
  }

  public contentsOf(tabId: TabId): number | undefined {
    return this.windowOf(tabId)?.tabs.view(tabId)?.contentsId;
  }

  private windowOf(tabId: TabId): BrowserWindowController | undefined {
    return this.windows
      .privateOnes()
      .find((window: BrowserWindowController): boolean => window.tabs.tab(tabId) !== undefined);
  }
}
