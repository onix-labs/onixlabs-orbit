import type { BrowserState } from '@shared/browser/browser-state';
import type { BrowserStateListener } from '@shared/browser/browser-state-listener';
import { isTabId } from '@shared/browser/is-tab-id';
import type { NavigateRequest } from '@shared/browser/navigate-request';
import type { NewTabRequest } from '@shared/browser/new-tab-request';
import type { PageBounds } from '@shared/browser/page-bounds';
import { resolveAddress } from '@shared/browser/resolve-address';
import type { TabCommandRequest } from '@shared/browser/tab-command-request';
import type { TabId } from '@shared/browser/tab-id';
import type { TabRequest } from '@shared/browser/tab-request';
import type { TabState } from '@shared/browser/tab-state';
import type { BrowserApi } from '@shared/ipc/browser-api';
import type { Unsubscribe } from '@shared/ipc/unsubscribe';

/**
 * In-memory tabs for {@link PreviewOrbitBridge}: no pages are drawn, but the tab strip and address
 * bar behave as they do in the app.
 */
export class PreviewBrowser implements BrowserApi {
  public lastBounds: PageBounds | undefined = undefined;

  private tabs: Array<TabState> = [];
  private activeTabId: TabId | undefined = undefined;
  private nextId: number = 1;
  private readonly listeners: Set<BrowserStateListener> = new Set<BrowserStateListener>();

  public async getState(): Promise<BrowserState> {
    if (this.tabs.length === 0) {
      this.open('https://duckduckgo.com/');
    }
    return Promise.resolve(this.state());
  }

  public async newTab(request: NewTabRequest): Promise<BrowserState> {
    this.open(request.input === undefined ? 'https://duckduckgo.com/' : this.resolve(request.input));
    return Promise.resolve(this.changed());
  }

  public async closeTab(request: TabRequest): Promise<BrowserState> {
    this.tabs = this.tabs.filter((tab: TabState): boolean => tab.id !== request.tabId);
    if (this.activeTabId === request.tabId) {
      this.activeTabId = this.tabs.at(-1)?.id;
    }
    return Promise.resolve(this.changed());
  }

  public async activateTab(request: TabRequest): Promise<BrowserState> {
    this.activeTabId = request.tabId;
    return Promise.resolve(this.changed());
  }

  public async navigate(request: NavigateRequest): Promise<BrowserState> {
    const url: string = this.resolve(request.input);
    this.tabs = this.tabs.map((tab: TabState): TabState =>
      tab.id === request.tabId ? { ...tab, url, title: url } : tab,
    );
    return Promise.resolve(this.changed());
  }

  public async runCommand(_request: TabCommandRequest): Promise<BrowserState> {
    return Promise.resolve(this.state());
  }

  public async setPageBounds(bounds: PageBounds): Promise<BrowserState> {
    this.lastBounds = bounds;
    return Promise.resolve(this.state());
  }

  public onStateChanged(listener: BrowserStateListener): Unsubscribe {
    this.listeners.add(listener);
    return (): void => {
      this.listeners.delete(listener);
    };
  }

  private open(url: string): void {
    const id: string = `tab-${String(this.nextId++)}`;
    if (!isTabId(id)) {
      return;
    }
    this.tabs.push({
      id,
      url,
      title: url,
      faviconUrl: undefined,
      isLoading: false,
      canGoBack: false,
      canGoForward: false,
    });
    this.activeTabId = id;
  }

  private resolve(input: string): string {
    return resolveAddress(input, 'https://duckduckgo.com/?q=%s');
  }

  private state(): BrowserState {
    return { tabs: [...this.tabs], activeTabId: this.activeTabId };
  }

  private changed(): BrowserState {
    const state: BrowserState = this.state();
    for (const listener of this.listeners) {
      listener(state);
    }
    return state;
  }
}
