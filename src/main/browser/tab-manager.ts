import type { BrowserState } from '@shared/browser/browser-state';
import { resolveAddress } from '@shared/browser/resolve-address';
import { TabCommand } from '@shared/browser/tab-command';
import type { TabId } from '@shared/browser/tab-id';
import type { TabState } from '@shared/browser/tab-state';
import type { PageBounds } from '@shared/browser/page-bounds';

import type { PageView } from './page-view';
import type { PageViewFactory } from './page-view-factory';
import type { PageViewState } from './page-view-state';
import type { TabEntry } from './tab-entry';
import type { TabIdSource } from './tab-id-source';
import type { TabsChangedListener } from './tabs-changed-listener';

const hiddenBounds: PageBounds = { x: 0, y: 0, width: 0, height: 0, isVisible: false };

/**
 * One window's tabs. A window always has at least one tab: closing the last opens the home page.
 * Only the active tab's page is drawn, at the bounds the window last reported.
 */
export class TabManager {
  private readonly tabs: Map<TabId, TabEntry> = new Map<TabId, TabEntry>();
  private order: Array<TabId> = [];
  private activeId: TabId | undefined = undefined;
  private bounds: PageBounds = hiddenBounds;

  public constructor(
    private readonly views: PageViewFactory,
    private readonly ids: TabIdSource,
    private readonly homePage: () => string,
    private readonly searchUrl: string,
    private readonly onChanged: TabsChangedListener,
  ) {}

  public get state(): BrowserState {
    return {
      tabs: this.order.flatMap((id: TabId): Array<TabState> => {
        const entry: TabEntry | undefined = this.tabs.get(id);
        return entry === undefined ? [] : [entry.state];
      }),
      activeTabId: this.activeId,
    };
  }

  public ensureTab(): BrowserState {
    if (this.order.length === 0) {
      this.open(this.homePage());
    }
    return this.state;
  }

  public newTab(input: string | undefined): BrowserState {
    this.open(input === undefined ? this.homePage() : resolveAddress(input, this.searchUrl));
    return this.state;
  }

  public close(id: TabId): BrowserState {
    const entry: TabEntry | undefined = this.tabs.get(id);
    if (entry === undefined) {
      return this.state;
    }
    const index: number = this.order.indexOf(id);
    entry.view.close();
    this.tabs.delete(id);
    this.order = this.order.filter((candidate: TabId): boolean => candidate !== id);
    if (this.activeId === id) {
      this.activeId = undefined;
      const neighbour: TabId | undefined = this.order[Math.min(index, this.order.length - 1)];
      if (neighbour !== undefined) {
        this.show(neighbour);
      }
    }
    if (this.order.length === 0) {
      this.open(this.homePage());
      return this.state;
    }
    return this.changed();
  }

  public activate(id: TabId): BrowserState {
    if (this.tabs.has(id)) {
      this.show(id);
    }
    return this.changed();
  }

  public navigate(id: TabId, input: string): BrowserState {
    this.tabs.get(id)?.view.load(resolveAddress(input, this.searchUrl));
    return this.state;
  }

  public run(id: TabId, command: TabCommand): BrowserState {
    const view: PageView | undefined = this.tabs.get(id)?.view;
    switch (command) {
      case TabCommand.Back:
        view?.goBack();
        break;
      case TabCommand.Forward:
        view?.goForward();
        break;
      case TabCommand.Reload:
        view?.reload();
        break;
      case TabCommand.Stop:
        view?.stop();
        break;
    }
    return this.state;
  }

  public setBounds(bounds: PageBounds): BrowserState {
    this.bounds = bounds;
    const active: TabEntry | undefined = this.activeId === undefined ? undefined : this.tabs.get(this.activeId);
    if (active !== undefined) {
      this.place(active.view);
    }
    return this.state;
  }

  public dispose(): void {
    for (const entry of this.tabs.values()) {
      entry.view.close();
    }
    this.tabs.clear();
    this.order = [];
    this.activeId = undefined;
  }

  private open(url: string): void {
    const id: TabId = this.ids.take();
    const view: PageView = this.views.create();
    const entry: TabEntry = {
      view,
      state: { id, url, title: url, faviconUrl: undefined, isLoading: true, canGoBack: false, canGoForward: false },
    };
    this.tabs.set(id, entry);
    const activeIndex: number = this.activeId === undefined ? -1 : this.order.indexOf(this.activeId);
    this.order.splice(activeIndex === -1 ? this.order.length : activeIndex + 1, 0, id);
    view.onChange((state: PageViewState): void => {
      entry.state = { ...state, id };
      this.changed();
    });
    view.onOpenRequest((requested: string): void => {
      this.open(requested);
    });
    this.show(id);
    view.load(url);
    this.changed();
  }

  private show(id: TabId): void {
    if (this.activeId !== undefined && this.activeId !== id) {
      this.tabs.get(this.activeId)?.view.hide();
    }
    this.activeId = id;
    const entry: TabEntry | undefined = this.tabs.get(id);
    if (entry !== undefined) {
      this.place(entry.view);
    }
  }

  private place(view: PageView): void {
    if (this.bounds.isVisible && this.bounds.width > 0 && this.bounds.height > 0) {
      view.show(this.bounds);
    } else {
      view.hide();
    }
  }

  private changed(): BrowserState {
    const state: BrowserState = this.state;
    this.onChanged(state);
    return state;
  }
}
