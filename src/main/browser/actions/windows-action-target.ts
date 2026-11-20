import type { TabId } from '@shared/browser/tab-id';
import type { TabState } from '@shared/browser/tab-state';

import type { BrowserWindows } from '../browser-windows';
import type { BrowserWindowController } from '../window/browser-window-controller';
import { BrowserActionTarget } from './browser-action-target';
import type { BrowserTabSummary } from './browser-tab-summary';

/**
 * {@link BrowserActionTarget} over the browser's ordinary windows.
 */
export class WindowsActionTarget extends BrowserActionTarget {
  public constructor(private readonly windows: BrowserWindows) {
    super();
  }

  public listTabs(): ReadonlyArray<BrowserTabSummary> {
    return this.windows.ordinary().flatMap((window: BrowserWindowController): Array<BrowserTabSummary> =>
      window.state.tabs.map((tab: TabState): BrowserTabSummary => ({
        tabId: tab.id,
        title: tab.title,
        url: tab.url,
        isActive: tab.id === window.state.activeTabId,
      })),
    );
  }

  public findTab(tabId: TabId): TabState | undefined {
    return this.windowOf(tabId)?.tabs.tab(tabId);
  }

  public async openTab(url: string): Promise<TabId | undefined> {
    const window: BrowserWindowController = this.windows.lastUsedOrdinary() ?? (await this.windows.openOrdinary());
    window.tabs.ensureTab();
    return window.tabs.openUrl(url, false);
  }

  public closeTab(tabId: TabId): boolean {
    const window: BrowserWindowController | undefined = this.windowOf(tabId);
    if (window === undefined || window.state.lock.lockTabs) {
      return false;
    }
    window.tabs.close(tabId);
    return true;
  }

  public contentsOf(tabId: TabId): number | undefined {
    return this.windowOf(tabId)?.tabs.view(tabId)?.contentsId;
  }

  private windowOf(tabId: TabId): BrowserWindowController | undefined {
    return this.windows
      .ordinary()
      .find((window: BrowserWindowController): boolean => window.tabs.tab(tabId) !== undefined);
  }
}
