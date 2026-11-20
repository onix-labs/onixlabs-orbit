import type { BrowserState } from '@shared/browser/browser-state';
import { TabCommand } from '@shared/browser/tab-command';
import type { TabId } from '@shared/browser/tab-id';
import type { TabState } from '@shared/browser/tab-state';
import { beforeEach, describe, expect, it } from 'vitest';

import type { OpenRequestListener } from './open-request-listener';
import { PageView } from './page-view';
import { PageViewFactory } from './page-view-factory';
import type { PageViewListener } from './page-view-listener';
import { TabIdSource } from './tab-id-source';
import { TabManager } from './tab-manager';
import type { ViewBounds } from './view-bounds';

class FakePageView extends PageView {
  public readonly loaded: Array<string> = [];
  public readonly commands: Array<string> = [];
  public visibleAt: ViewBounds | undefined = undefined;
  public isClosed: boolean = false;
  public changeListener: PageViewListener | undefined = undefined;
  public openListener: OpenRequestListener | undefined = undefined;

  public load(url: string): void {
    this.loaded.push(url);
  }

  public goBack(): void {
    this.commands.push('back');
  }

  public goForward(): void {
    this.commands.push('forward');
  }

  public reload(): void {
    this.commands.push('reload');
  }

  public stop(): void {
    this.commands.push('stop');
  }

  public show(bounds: ViewBounds): void {
    this.visibleAt = bounds;
  }

  public hide(): void {
    this.visibleAt = undefined;
  }

  public close(): void {
    this.isClosed = true;
  }

  public onChange(listener: PageViewListener): void {
    this.changeListener = listener;
  }

  public onOpenRequest(listener: OpenRequestListener): void {
    this.openListener = listener;
  }
}

class FakePageViewFactory extends PageViewFactory {
  public readonly views: Array<FakePageView> = [];

  public create(): FakePageView {
    const view: FakePageView = new FakePageView();
    this.views.push(view);
    return view;
  }
}

const home: string = 'https://home.example/';
const bounds: ViewBounds = { x: 64, y: 100, width: 800, height: 600 };

describe('TabManager', (): void => {
  let views: FakePageViewFactory;
  let changes: Array<BrowserState>;
  let tabs: TabManager;

  beforeEach((): void => {
    views = new FakePageViewFactory();
    changes = [];
    tabs = new TabManager(
      views,
      new TabIdSource(),
      (): string => home,
      'https://search.example/?q=%s',
      (state: BrowserState): void => {
        changes.push(state);
      },
    );
  });

  function tabIds(): ReadonlyArray<TabId> {
    return tabs.state.tabs.map((tab: TabState): TabId => tab.id);
  }

  it('opens the home page when a window first asks for its tabs', (): void => {
    const state: BrowserState = tabs.ensureTab();
    expect(state.tabs).toHaveLength(1);
    expect(views.views[0]?.loaded).toEqual([home]);
    expect(state.activeTabId).toBe(state.tabs[0]?.id);
  });

  it('opens a new tab next to the active one and shows it', (): void => {
    tabs.ensureTab();
    tabs.newTab('example.com');
    const [first] = tabIds();
    if (first === undefined) {
      throw new Error('No first tab.');
    }
    tabs.activate(first);
    tabs.newTab('another.example');
    expect(tabs.state.tabs.map((tab: TabState): string => tab.url)).toEqual([
      home,
      'https://another.example/',
      'https://example.com/',
    ]);
  });

  it('draws only the active page, at the reported bounds', (): void => {
    tabs.ensureTab();
    tabs.setBounds({ ...bounds, isVisible: true });
    tabs.newTab(undefined);
    expect(views.views[0]?.visibleAt).toBeUndefined();
    expect(views.views[1]?.visibleAt).toEqual({ ...bounds, isVisible: true });
  });

  it('hides the page when the browser is not showing', (): void => {
    tabs.ensureTab();
    tabs.setBounds({ ...bounds, isVisible: true });
    tabs.setBounds({ ...bounds, isVisible: false });
    expect(views.views[0]?.visibleAt).toBeUndefined();
  });

  it('shows the neighbour when the active tab closes', (): void => {
    tabs.ensureTab();
    tabs.newTab('b.example');
    const [first, second] = tabIds();
    if (first === undefined || second === undefined) {
      throw new Error('Expected two tabs.');
    }
    const state: BrowserState = tabs.close(second);
    expect(views.views[1]?.isClosed).toBe(true);
    expect(state.activeTabId).toBe(first);
  });

  it('opens the home page when the last tab closes', (): void => {
    const [only] = tabs.ensureTab().tabs;
    if (only === undefined) {
      throw new Error('Expected a tab.');
    }
    const state: BrowserState = tabs.close(only.id);
    expect(state.tabs).toHaveLength(1);
    expect(state.tabs[0]?.id).not.toBe(only.id);
  });

  it('searches for words typed in the address bar', (): void => {
    const [tab] = tabs.ensureTab().tabs;
    if (tab === undefined) {
      throw new Error('Expected a tab.');
    }
    tabs.navigate(tab.id, 'orbit browser');
    expect(views.views[0]?.loaded.at(-1)).toBe('https://search.example/?q=orbit%20browser');
  });

  it('passes navigation commands to the page', (): void => {
    const [tab] = tabs.ensureTab().tabs;
    if (tab === undefined) {
      throw new Error('Expected a tab.');
    }
    tabs.run(tab.id, TabCommand.Back);
    tabs.run(tab.id, TabCommand.Reload);
    expect(views.views[0]?.commands).toEqual(['back', 'reload']);
  });

  it('reports what the page says about itself', (): void => {
    tabs.ensureTab();
    views.views[0]?.changeListener?.({
      url: 'https://home.example/welcome',
      title: 'Welcome',
      faviconUrl: undefined,
      isLoading: false,
      canGoBack: true,
      canGoForward: false,
    });
    expect(changes.at(-1)?.tabs[0]).toMatchObject({ title: 'Welcome', canGoBack: true });
  });

  it('opens a link a page sends to a new tab', (): void => {
    tabs.ensureTab();
    views.views[0]?.openListener?.('https://linked.example/');
    expect(tabs.state.tabs).toHaveLength(2);
    expect(views.views[1]?.loaded).toEqual(['https://linked.example/']);
  });
});
