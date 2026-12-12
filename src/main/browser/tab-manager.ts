import type { BrowserState } from '@shared/browser/browser-state';
import { classifyLoadError } from '@shared/browser/classify-load-error';
import { InternalPage } from '@shared/browser/internal-page';
import { internalPageUrl } from '@shared/browser/internal-page-url';
import type { PageBounds } from '@shared/browser/page-bounds';
import type { PageError } from '@shared/browser/page-error';
import { PageErrorKind } from '@shared/browser/page-error-kind';
import { parseInternalPage } from '@shared/browser/parse-internal-page';
import { resolveInput } from '@shared/browser/resolve-input';
import { TabCommand } from '@shared/browser/tab-command';
import type { TabId } from '@shared/browser/tab-id';
import type { TabState } from '@shared/browser/tab-state';
import { unlockedWindow } from '@shared/browser/unlocked-window';
import type { WindowLock } from '@shared/browser/window-lock';

import type { ClosedTab } from './closed-tab';
import type { FoundInPage } from './found-in-page';
import { hostOf } from './host-of';
import { isTabUrl } from './is-tab-url';
import { isWebUrl } from './is-web-url';
import { isLocalFileUrl } from './local-files/is-local-file-url';
import type { LoadFailure } from './load-failure';
import { nextZoomFactor } from './next-zoom-factor';
import type { OpenRequest } from './open-request';
import type { PageContextMenuRequest } from './page-context-menu-request';
import type { PageView } from './page-view';
import type { OpenTabOptions } from './open-tab-options';
import { PageReports } from './page-reports';
import type { PageViewObserver } from './page-view-observer';
import type { PageViewState } from './page-view-state';
import type { SavedTab } from './saved-tab';
import type { SavedTabs } from './saved-tabs';
import type { TabEntry } from './tab-entry';
import type { TabManagerDependencies } from './tab-manager-dependencies';
import { SilentPageViewObserver } from './silent-page-view-observer';
import type { TabHistory } from './tab-history';
import { TabObserver } from './tab-observer';

const hiddenBounds: PageBounds = { x: 0, y: 0, width: 0, height: 0, isVisible: false };
const closedTabsKept: number = 25;
// A navigation replaced by another reports this; it is not a failure worth showing.
const abortedCode: number = -3;
// Blocked requests come in bursts; the window hears of them once a burst has passed.
const countDelayMs: number = 250;

const internalTitles: Readonly<Record<InternalPage, string>> = {
  [InternalPage.NewTab]: 'New Tab',
  [InternalPage.History]: 'History',
  [InternalPage.Bookmarks]: 'Bookmarks',
  [InternalPage.Permissions]: 'Site Permissions',
};

/**
 * One window's tabs. A window always has at least one tab: closing the last opens a new one. Pinned
 * tabs come first. Only the active tab's page is drawn, at the bounds the window last reported, and
 * only when it shows a website: Orbit's own pages and error pages are drawn by the window itself.
 */
export class TabManager extends PageReports {
  private readonly tabs: Map<TabId, TabEntry> = new Map<TabId, TabEntry>();
  private order: Array<TabId> = [];
  private activeId: TabId | undefined = undefined;
  private bounds: PageBounds = hiddenBounds;
  private lock: WindowLock = unlockedWindow;
  private readonly closed: Array<ClosedTab> = [];
  private pendingRestore: SavedTabs | undefined = undefined;
  private countTimer: ReturnType<typeof setTimeout> | undefined = undefined;
  private readonly pendingLinks: Array<string> = [];

  public constructor(private readonly dependencies: TabManagerDependencies) {
    super();
  }

  public get state(): BrowserState {
    return {
      tabs: this.order.flatMap((id: TabId): Array<TabState> => {
        const entry: TabEntry | undefined = this.tabs.get(id);
        return entry === undefined ? [] : [entry.state];
      }),
      activeTabId: this.activeId,
      isPrivate: this.dependencies.isPrivate,
      lock: this.lock,
      canReopenClosedTab: this.closed.length > 0,
    };
  }

  public get isVisible(): boolean {
    return this.bounds.isVisible;
  }

  /** The tab that is showing. */
  public get activeTab(): TabState | undefined {
    return this.activeId === undefined ? undefined : this.tabs.get(this.activeId)?.state;
  }

  public tab(id: TabId): TabState | undefined {
    return this.tabs.get(id)?.state;
  }

  public view(id: TabId): PageView | undefined {
    return this.tabs.get(id)?.view;
  }

  /** Finds the tab showing a page, by the page's web contents. */
  public tabForContents(contentsId: number): TabId | undefined {
    for (const [id, entry] of this.tabs) {
      if (entry.view.contentsId === contentsId) {
        return id;
      }
    }
    return undefined;
  }

  /**
   * Restores a window's tabs from the last session when it first asks for them. Only the tab that
   * was showing loads at once; the others load when they are first shown.
   * @param saved The tabs.
   */
  public restoreOnStart(saved: SavedTabs): void {
    this.pendingRestore = saved;
  }

  public ensureTab(): BrowserState {
    if (this.order.length > 0) {
      return this.state;
    }
    const saved: SavedTabs | undefined = this.pendingRestore;
    this.pendingRestore = undefined;
    const links: ReadonlyArray<string> = this.pendingLinks.splice(0);
    if (saved !== undefined && saved.tabs.length > 0) {
      this.restore(saved);
    } else if (links.length === 0) {
      this.open(this.dependencies.homePage(), { activate: true });
    }
    // A link another app handed over opens after what is restored, and shows.
    for (const link of links) {
      this.open(link, { activate: true });
    }
    return this.changed();
  }

  /**
   * Opens a web address in a new tab that shows, as a link another app hands over does: at once if
   * the window has its tabs, else as soon as it asks for them.
   * @param url The address; only web addresses open.
   */
  public openWhenReady(url: string): void {
    if (!isWebUrl(url)) {
      return;
    }
    this.openShownWhenReady(url);
  }

  /**
   * Opens a local file the user opened (from Finder, say) in a new tab that shows, as
   * {@link openWhenReady} does a link. Its page loads only once the file was granted
   * (`LocalFileAccess`); nothing else reaches here.
   * @param url The file's `file:` address.
   */
  public openLocalFileWhenReady(url: string): void {
    if (!isLocalFileUrl(url)) {
      return;
    }
    this.openShownWhenReady(url);
  }

  /**
   * Opens a tab next to the active one and shows it.
   * @param input What to open: an address, words to search for, or nothing for the new tab page.
   * @returns Returns the window's tabs.
   */
  public newTab(input: string | undefined): BrowserState {
    // With nothing to open, the home page when the user chose it for new tabs.
    const opened: string | undefined = input ?? this.dependencies.newTabUrl();
    if (opened === undefined) {
      this.openInternal(InternalPage.NewTab);
    } else {
      this.openInput(opened, true);
    }
    return this.changed();
  }

  /**
   * Opens an address in a new tab, as links, bookmarks and agents do.
   * @param url The address; only web addresses (and a web page's source) open.
   * @param inBackground Whether to leave the current tab showing.
   * @returns Returns the new tab's id, or `undefined` when the address was refused.
   */
  public openUrl(url: string, inBackground: boolean): TabId | undefined {
    if (!isTabUrl(url)) {
      return undefined;
    }
    const id: TabId = this.open(url, { activate: !inBackground });
    this.changed();
    return id;
  }

  /**
   * Shows one of Orbit's own pages: switches to the tab already showing it, or opens one.
   * @param page The page.
   * @returns Returns the window's tabs.
   */
  public showInternal(page: InternalPage): BrowserState {
    const existing: TabId | undefined = this.order.find(
      (id: TabId): boolean => this.tabs.get(id)?.state.internalPage === page,
    );
    if (existing !== undefined && page !== InternalPage.NewTab) {
      this.show(existing);
    } else {
      this.openInternal(page);
    }
    return this.changed();
  }

  /**
   * Closes a tab once its page agrees: at once, unless the page says it has unsaved changes, when
   * the user is asked first (and the tab stays if they choose to).
   * @param id The tab.
   * @returns Returns the window's tabs.
   */
  public close(id: TabId): BrowserState {
    this.closeWhenAllowed(id, (): void => undefined);
    return this.state;
  }

  /**
   * Closes a tab as `close` does, and says once it has closed or its page kept it.
   * @param id The tab.
   * @returns Returns whether the tab closed.
   */
  public async closeConfirmed(id: TabId): Promise<boolean> {
    return new Promise<boolean>((resolve: (closed: boolean) => void): void => {
      this.closeWhenAllowed(id, resolve);
    });
  }

  private closeWhenAllowed(id: TabId, done: (closed: boolean) => void): void {
    const entry: TabEntry | undefined = this.tabs.get(id);
    if (this.lock.lockTabs || entry === undefined) {
      done(false);
      return;
    }
    entry.view.confirmClose(
      (): void => {
        // The tab may have gone another way while its page was deciding.
        if (this.tabs.get(id) !== entry) {
          done(false);
          return;
        }
        this.remove(id);
        if (this.order.length === 0) {
          this.openInternal(InternalPage.NewTab);
        }
        this.changed();
        done(true);
      },
      (): void => {
        done(false);
      },
    );
  }

  /** Closes every tab but this one and the pinned ones. */
  public closeOthers(id: TabId): BrowserState {
    if (this.lock.lockTabs || !this.tabs.has(id)) {
      return this.state;
    }
    for (const other of [...this.order]) {
      if (other !== id && this.tabs.get(other)?.state.isPinned !== true) {
        this.remove(other);
      }
    }
    this.show(id);
    return this.changed();
  }

  /** Closes the tabs after this one, leaving pinned tabs, which come first anyway. */
  public closeToRight(id: TabId): BrowserState {
    const index: number = this.order.indexOf(id);
    if (this.lock.lockTabs || index === -1) {
      return this.state;
    }
    const closing: ReadonlyArray<TabId> = this.order
      .slice(index + 1)
      .filter((other: TabId): boolean => this.tabs.get(other)?.state.isPinned !== true);
    // When the tab showing goes, the tab whose menu it was shows, as in other browsers.
    const wasShowing: boolean = this.activeId !== undefined && closing.includes(this.activeId);
    for (const other of closing) {
      this.remove(other);
    }
    if (wasShowing) {
      this.show(id);
    }
    return this.changed();
  }

  /**
   * Where a tab would reopen from: its address, as a session keeps it.
   * @param id The tab.
   * @returns Returns the address (`orbit://` for Orbit's own pages), or `undefined` for an unknown tab.
   */
  public reopenableUrl(id: TabId): string | undefined {
    const entry: TabEntry | undefined = this.tabs.get(id);
    return entry === undefined ? undefined : (entry.pendingUrl ?? entry.state.error?.url ?? entry.state.url);
  }

  /**
   * Carries on to a site whose certificate failed, as the user chose on its error page: trusts that
   * certificate for the site until Orbit quits (or the private window closes), and loads it again.
   * Refused where the error page offered no such choice, checked again now.
   * @param id The tab.
   * @returns Returns the window's tabs.
   */
  public proceedPastCertificate(id: TabId): BrowserState {
    const entry: TabEntry | undefined = this.tabs.get(id);
    const error: PageError | undefined = entry?.state.error;
    if (entry !== undefined && error?.kind === PageErrorKind.NotSecure) {
      // A site with no secure connection, opened over plain `http:` as the user chose.
      this.dependencies.upgrades.allowPlain(error.url);
      this.loadInto(entry, error.url);
      return this.changed();
    }
    if (entry === undefined || error?.certificate?.canProceed !== true) {
      return this.state;
    }
    if (this.dependencies.certificates.proceed(error.url, error.certificate)) {
      this.loadInto(entry, error.url);
    }
    return this.changed();
  }

  public reopenClosed(): BrowserState {
    const last: ClosedTab | undefined = this.closed.pop();
    if (last === undefined) {
      return this.state;
    }
    // Its back and forward list comes back with it, as it does after a restart.
    const id: TabId = this.open(last.url, {
      activate: true,
      isPinned: last.isPinned,
      title: last.title,
      lazy: true,
      history: last.history,
    });
    this.moveTo(id, last.index);
    return this.changed();
  }

  public duplicate(id: TabId): BrowserState {
    const entry: TabEntry | undefined = this.tabs.get(id);
    if (entry !== undefined) {
      if (entry.state.internalPage === undefined) {
        this.open(entry.pendingUrl ?? entry.state.url, { activate: true, title: entry.state.title });
      } else {
        this.openInternal(entry.state.internalPage);
      }
    }
    return this.changed();
  }

  public setPinned(id: TabId, isPinned: boolean): BrowserState {
    const entry: TabEntry | undefined = this.tabs.get(id);
    if (entry !== undefined && entry.state.isPinned !== isPinned) {
      entry.state = { ...entry.state, isPinned };
      // Pinned tabs go to the end of the pinned group; unpinned ones to the start of the rest.
      this.order = this.order.filter((candidate: TabId): boolean => candidate !== id);
      this.order.splice(this.pinnedCount(), 0, id);
    }
    return this.changed();
  }

  public setMuted(id: TabId, isMuted: boolean): BrowserState {
    const entry: TabEntry | undefined = this.tabs.get(id);
    if (entry !== undefined) {
      entry.view.setMuted(isMuted);
      entry.state = { ...entry.state, isMuted };
    }
    return this.changed();
  }

  /**
   * Moves a tab to another place in the strip. A tab stays in its group: pinned tabs among the
   * pinned ones, the rest after them.
   * @param id The tab.
   * @param index Where it goes.
   * @returns Returns the window's tabs.
   */
  public move(id: TabId, index: number): BrowserState {
    if (this.lock.lockTabs || !this.tabs.has(id)) {
      return this.state;
    }
    this.moveTo(id, index);
    return this.changed();
  }

  public activate(id: TabId): BrowserState {
    if (this.tabs.has(id)) {
      this.show(id);
    }
    return this.changed();
  }

  /**
   * Shows a tab by its place, as Command-1 to Command-9 do: 9 is always the last tab.
   * @param position From 1.
   * @returns Returns the window's tabs.
   */
  public activateAt(position: number): BrowserState {
    const id: TabId | undefined = position >= 9 ? this.order.at(-1) : this.order[position - 1];
    return id === undefined ? this.state : this.activate(id);
  }

  /** Shows the next tab, or the previous one, wrapping round. */
  public activateNeighbour(step: number): BrowserState {
    if (this.activeId === undefined || this.order.length === 0) {
      return this.state;
    }
    const index: number = this.order.indexOf(this.activeId);
    const next: TabId | undefined = this.order[(index + step + this.order.length) % this.order.length];
    return next === undefined ? this.state : this.activate(next);
  }

  public navigate(id: TabId, input: string): BrowserState {
    const entry: TabEntry | undefined = this.tabs.get(id);
    if (entry === undefined) {
      return this.state;
    }
    const page: InternalPage | undefined = parseInternalPage(input);
    if (page !== undefined) {
      entry.state = this.internalState(entry.state.id, page, entry.state.isPinned);
      this.placeActive();
      return this.changed();
    }
    this.loadInto(entry, resolveInput(input, this.dependencies.searchUrl(), this.dependencies.searchShortcuts()));
    return this.changed();
  }

  public run(id: TabId, command: TabCommand): BrowserState {
    const entry: TabEntry | undefined = this.tabs.get(id);
    if (entry === undefined) {
      return this.state;
    }
    switch (command) {
      case TabCommand.Back:
        entry.view.goBack();
        break;
      case TabCommand.Forward:
        entry.view.goForward();
        break;
      case TabCommand.Reload:
      case TabCommand.ReloadIgnoringCache:
        this.reload(entry, command === TabCommand.ReloadIgnoringCache);
        break;
      case TabCommand.Stop:
        entry.view.stop();
        break;
      case TabCommand.ZoomIn:
      case TabCommand.ZoomOut:
        this.zoom(entry, nextZoomFactor(entry.state.zoomFactor, command === TabCommand.ZoomIn));
        break;
      case TabCommand.ZoomReset:
        this.zoom(entry, 1);
        break;
      case TabCommand.Duplicate:
        return this.duplicate(id);
      case TabCommand.Pin:
      case TabCommand.Unpin:
        return this.setPinned(id, command === TabCommand.Pin);
      case TabCommand.Mute:
      case TabCommand.Unmute:
        return this.setMuted(id, command === TabCommand.Mute);
      case TabCommand.CloseOthers:
        return this.closeOthers(id);
      case TabCommand.Print:
        entry.view.print();
        break;
      case TabCommand.Inspect:
        entry.view.inspect();
        break;
    }
    return this.changed();
  }

  public find(id: TabId, text: string, forward: boolean, findNext: boolean): void {
    this.tabs.get(id)?.view.find(text, forward, findNext);
  }

  public stopFinding(id: TabId): void {
    this.tabs.get(id)?.view.stopFinding();
  }

  public setBounds(bounds: PageBounds): BrowserState {
    this.bounds = bounds;
    this.placeActive();
    return this.state;
  }

  public setLock(lock: WindowLock): BrowserState {
    this.lock = lock;
    return this.changed();
  }

  /** Gives the keyboard to the active page, as after choosing a suggestion. */
  public focusActivePage(): void {
    const entry: TabEntry | undefined = this.activeId === undefined ? undefined : this.tabs.get(this.activeId);
    if (entry !== undefined && this.isDrawn(entry)) {
      entry.view.focus();
    }
  }

  /** The tabs closed in the window, oldest first, as a session keeps them. */
  public get closedTabs(): ReadonlyArray<ClosedTab> {
    return [...this.closed];
  }

  /** Starts from the tabs closed before the last restart, so ⇧⌘T reopens them. */
  public restoreClosedTabs(tabs: ReadonlyArray<ClosedTab>): void {
    this.closed.splice(0, this.closed.length, ...tabs.slice(-closedTabsKept));
  }

  /**
   * The window's tabs as a session keeps them. Orbit's own pages are kept as the new tab page. Local
   * files aren't kept: a file opens only when the user opens it, not on a later start.
   */
  public snapshot(): SavedTabs {
    const kept: ReadonlyArray<TabId> = this.order.filter((id: TabId): boolean => {
      const entry: TabEntry | undefined = this.tabs.get(id);
      return entry !== undefined && !isLocalFileUrl(entry.pendingUrl ?? entry.state.error?.url ?? entry.state.url);
    });
    const tabs: Array<SavedTab> = kept.flatMap((id: TabId): Array<SavedTab> => {
      const entry: TabEntry | undefined = this.tabs.get(id);
      if (entry === undefined) {
        return [];
      }
      const url: string = entry.pendingUrl ?? entry.state.error?.url ?? entry.state.url;
      const history: TabHistory | undefined = this.historyOf(entry);
      return [
        history === undefined
          ? { url, title: entry.state.title, isPinned: entry.state.isPinned }
          : { url, title: entry.state.title, isPinned: entry.state.isPinned, history },
      ];
    });
    return { tabs, activeIndex: this.activeId === undefined ? 0 : Math.max(0, kept.indexOf(this.activeId)) };
  }

  public dispose(): void {
    if (this.countTimer !== undefined) {
      clearTimeout(this.countTimer);
    }
    for (const entry of this.tabs.values()) {
      entry.view.close();
    }
    this.tabs.clear();
    this.order = [];
    this.activeId = undefined;
  }

  // At once if the window has its tabs, else as soon as it asks for them.
  private openShownWhenReady(url: string): void {
    if (this.order.length > 0) {
      this.open(url, { activate: true });
      this.changed();
    } else {
      this.pendingLinks.push(url);
    }
  }

  private restore(saved: SavedTabs): void {
    const ids: Array<TabId> = saved.tabs.map((tab: SavedTab): TabId =>
      this.open(tab.url, {
        activate: false,
        isPinned: tab.isPinned,
        title: tab.title,
        lazy: true,
        history: tab.history,
      }),
    );
    // Pinned tabs come first even if a hand-edited session lists them later.
    this.order = [
      ...ids.filter((id: TabId): boolean => this.tabs.get(id)?.state.isPinned === true),
      ...ids.filter((id: TabId): boolean => this.tabs.get(id)?.state.isPinned !== true),
    ];
    const active: TabId | undefined = ids[Math.min(Math.max(saved.activeIndex, 0), ids.length - 1)];
    if (active !== undefined) {
      this.show(active);
    }
  }

  private openInput(input: string, activate: boolean): void {
    const page: InternalPage | undefined = parseInternalPage(input);
    if (page === undefined) {
      this.open(resolveInput(input, this.dependencies.searchUrl(), this.dependencies.searchShortcuts()), { activate });
    } else {
      this.openInternal(page);
    }
  }

  private openInternal(page: InternalPage): TabId {
    const id: TabId = this.open(internalPageUrl(page), { activate: true, internalPage: page });
    return id;
  }

  private open(url: string, options: OpenTabOptions): TabId {
    const id: TabId = this.dependencies.ids.take();
    const view: PageView = this.dependencies.views.create();
    const restoredPage: InternalPage | undefined = options.internalPage ?? parseInternalPage(url);
    const isPinned: boolean = options.isPinned === true;
    const entry: TabEntry = {
      view,
      state:
        restoredPage === undefined
          ? this.webState(id, url, options.title ?? url, isPinned)
          : this.internalState(id, restoredPage, isPinned),
      pendingUrl: restoredPage === undefined && options.lazy === true ? url : undefined,
      pendingHistory: restoredPage === undefined && options.lazy === true ? options.history : undefined,
      lastShownAt: this.dependencies.now(),
      isBusy: false,
      recordedUrl: undefined,
    };
    this.tabs.set(id, entry);
    const activeIndex: number = this.activeId === undefined ? -1 : this.order.indexOf(this.activeId);
    const after: number = activeIndex === -1 ? this.order.length : activeIndex + 1;
    this.order.splice(isPinned ? Math.min(after, this.pinnedCount()) : Math.max(after, this.pinnedCount()), 0, id);
    view.observe(this.observerFor(entry));
    if (restoredPage === undefined && options.lazy !== true) {
      this.loadInto(entry, url);
    }
    if (options.activate) {
      this.show(id);
    }
    return id;
  }

  private webState(id: TabId, url: string, title: string, isPinned: boolean): TabState {
    return {
      id,
      url,
      title,
      faviconUrl: undefined,
      isLoading: false,
      canGoBack: false,
      canGoForward: false,
      isPinned,
      isAudible: false,
      isMuted: false,
      zoomFactor: 1,
      blockedCount: 0,
      internalPage: undefined,
      error: undefined,
    };
  }

  private internalState(id: TabId, page: InternalPage, isPinned: boolean): TabState {
    return {
      ...this.webState(id, internalPageUrl(page), internalTitles[page], isPinned),
      internalPage: page,
    };
  }

  private loadInto(entry: TabEntry, url: string, history?: TabHistory): void {
    entry.pendingUrl = undefined;
    entry.pendingHistory = undefined;
    // The zoom shown is the site's; it reaches the page once the page shows the site.
    entry.state = {
      ...entry.state,
      url,
      internalPage: undefined,
      error: undefined,
      isLoading: true,
      zoomFactor: this.zoomFor(url),
    };
    if (history === undefined) {
      entry.view.load(url);
    } else {
      entry.view.restoreHistory(history);
    }
    this.placeActive();
  }

  private reload(entry: TabEntry, ignoreCache: boolean): void {
    if (entry.state.internalPage !== undefined) {
      return;
    }
    const failed: string | undefined = entry.state.error?.url;
    if (failed !== undefined) {
      this.loadInto(entry, failed);
      return;
    }
    entry.view.reload(ignoreCache);
  }

  private zoom(entry: TabEntry, factor: number): void {
    if (entry.state.internalPage !== undefined) {
      return;
    }
    entry.view.setZoomFactor(factor);
    entry.state = { ...entry.state, zoomFactor: factor };
    const host: string | undefined = hostOf(entry.state.url);
    if (host !== undefined) {
      this.dependencies.zoom.set(host, factor);
      // Every tab on the same site follows, as zoom is per site.
      for (const other of this.tabs.values()) {
        if (other !== entry && hostOf(other.state.url) === host && other.state.zoomFactor !== factor) {
          other.view.setZoomFactor(factor);
          other.state = { ...other.state, zoomFactor: factor };
        }
      }
    }
  }

  private zoomFor(url: string): number {
    const host: string | undefined = hostOf(url);
    return (host === undefined ? undefined : this.dependencies.zoom.factorFor(host)) ?? 1;
  }

  // Only once the page shows the site's document: Chromium keeps zoom per site, so zoom set while
  // the previous site's page still shows would change that site's zoom in every tab.
  private applyZoom(entry: TabEntry, url: string): void {
    const factor: number = this.zoomFor(url);
    if (factor !== entry.state.zoomFactor) {
      entry.state = { ...entry.state, zoomFactor: factor };
    }
    entry.view.setZoomFactor(factor);
  }

  private remove(id: TabId): void {
    const entry: TabEntry | undefined = this.tabs.get(id);
    if (entry === undefined) {
      return;
    }
    const index: number = this.order.indexOf(id);
    if (entry.state.internalPage !== InternalPage.NewTab) {
      const history: TabHistory | undefined = this.historyOf(entry);
      const closedTab: ClosedTab = {
        url: entry.pendingUrl ?? entry.state.error?.url ?? entry.state.url,
        title: entry.state.title,
        index,
        isPinned: entry.state.isPinned,
      };
      this.closed.push(history === undefined ? closedTab : { ...closedTab, history });
      if (this.closed.length > closedTabsKept) {
        this.closed.shift();
      }
    }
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
  }

  /**
   * Takes a tab out of this window, its page still running (its form, its scroll, its sound), for
   * another window's tab manager to adopt. Its neighbour shows in its place.
   * @param id The tab.
   * @returns Returns the tab, or `undefined` when it isn't here.
   */
  public detach(id: TabId): TabEntry | undefined {
    const entry: TabEntry | undefined = this.tabs.get(id);
    if (entry === undefined) {
      return undefined;
    }
    const index: number = this.order.indexOf(id);
    entry.view.hide();
    this.dependencies.views.release(entry.view);
    this.tabs.delete(id);
    this.order = this.order.filter((candidate: TabId): boolean => candidate !== id);
    if (this.activeId === id) {
      this.activeId = undefined;
      const neighbour: TabId | undefined = this.order[Math.min(index, this.order.length - 1)];
      if (neighbour !== undefined) {
        this.show(neighbour);
      }
    }
    this.changed();
    return entry;
  }

  /**
   * Takes in a tab another window of the same kind detached, page and all, and shows it.
   * @param entry The tab.
   * @param index Where it goes in the strip; the end when left out.
   * @returns Returns the window's tabs.
   */
  public adopt(entry: TabEntry, index?: number): BrowserState {
    const id: TabId = entry.state.id;
    this.dependencies.views.adopt(entry.view);
    this.tabs.set(id, entry);
    this.order.push(id);
    this.moveTo(id, index ?? this.order.length);
    entry.view.observe(this.observerFor(entry));
    this.show(id);
    return this.changed();
  }

  private moveTo(id: TabId, index: number): void {
    const isPinned: boolean = this.tabs.get(id)?.state.isPinned === true;
    const rest: Array<TabId> = this.order.filter((candidate: TabId): boolean => candidate !== id);
    const pinned: number = rest.filter(
      (candidate: TabId): boolean => this.tabs.get(candidate)?.state.isPinned === true,
    ).length;
    const lowest: number = isPinned ? 0 : pinned;
    const highest: number = isPinned ? pinned : rest.length;
    rest.splice(Math.min(Math.max(index, lowest), highest), 0, id);
    this.order = rest;
  }

  private pinnedCount(): number {
    return this.order.filter((id: TabId): boolean => this.tabs.get(id)?.state.isPinned === true).length;
  }

  private show(id: TabId): void {
    if (this.activeId !== undefined && this.activeId !== id) {
      const leaving: TabEntry | undefined = this.tabs.get(this.activeId);
      if (leaving !== undefined) {
        leaving.lastShownAt = this.dependencies.now();
      }
      leaving?.view.hide();
      // The link the pointer was on went with the page.
      this.dependencies.events.targetUrlChanged('');
    }
    this.activeId = id;
    const entry: TabEntry | undefined = this.tabs.get(id);
    if (entry !== undefined) {
      entry.lastShownAt = this.dependencies.now();
      this.loadPending(entry);
    }
    this.placeActive();
  }

  // A restored, reopened or sleeping tab loads when first shown, with its back and forward list
  // where it has one.
  private loadPending(entry: TabEntry): void {
    const url: string | undefined = entry.pendingUrl;
    const history: TabHistory | undefined = entry.pendingHistory;
    if (url === undefined) {
      return;
    }
    if (history === undefined) {
      this.loadInto(entry, url);
      return;
    }
    this.loadInto(entry, url, history);
  }

  // What a tab's back and forward list is now: the one waiting to load, else its page's.
  private historyOf(entry: TabEntry): TabHistory | undefined {
    if (entry.state.internalPage !== undefined) {
      return undefined;
    }
    return entry.pendingUrl === undefined ? entry.view.history() : entry.pendingHistory;
  }

  private placeActive(): void {
    const entry: TabEntry | undefined = this.activeId === undefined ? undefined : this.tabs.get(this.activeId);
    if (entry === undefined) {
      return;
    }
    if (this.isDrawn(entry) && this.bounds.isVisible && this.bounds.width > 0 && this.bounds.height > 0) {
      entry.view.show(this.bounds);
    } else {
      entry.view.hide();
    }
  }

  // Orbit's own pages and error pages are drawn by the window, so the web page stays hidden.
  private isDrawn(entry: TabEntry): boolean {
    return entry.state.internalPage === undefined && entry.state.error === undefined;
  }

  private observerFor(entry: TabEntry): PageViewObserver {
    return new TabObserver(this, entry);
  }

  public pageChanged(entry: TabEntry, state: PageViewState): void {
    if (entry.state.internalPage !== undefined) {
      return;
    }
    const title: string = state.title;
    entry.state = {
      ...entry.state,
      // Before its first page arrives a page reports no address; the tab keeps the one it is loading.
      url: entry.state.error === undefined && state.url !== '' ? state.url : entry.state.url,
      title: entry.state.error === undefined ? title : entry.state.title,
      faviconUrl: state.faviconUrl,
      isLoading: state.isLoading,
      canGoBack: state.canGoBack,
      canGoForward: state.canGoForward,
      isAudible: state.isAudible,
    };
    this.record(entry, state);
    if (state.faviconUrl !== undefined && entry.state.error === undefined) {
      this.dependencies.siteIcons.seen(state.url, state.faviconUrl);
    }
    this.changed();
  }

  public pageOpenRequested(request: OpenRequest): void {
    this.openUrl(request.url, request.inBackground);
  }

  public pageLoadFailed(entry: TabEntry, failure: LoadFailure): void {
    if (failure.code === abortedCode || entry.state.internalPage !== undefined) {
      return;
    }
    // A secure try of a plain address that failed: the user is told, and may carry on over `http:`.
    const plain: string | undefined = this.dependencies.upgrades.failedUpgrade(failure.url);
    if (plain !== undefined) {
      entry.state = {
        ...entry.state,
        url: plain,
        isLoading: false,
        error: { kind: PageErrorKind.NotSecure, code: failure.code, description: failure.description, url: plain },
      };
      this.placeActive();
      this.changed();
      return;
    }
    entry.state = {
      ...entry.state,
      url: failure.url,
      isLoading: false,
      error: {
        kind: classifyLoadError(failure.code),
        code: failure.code,
        description: failure.description,
        url: failure.url,
        certificate: failure.certificate,
      },
    };
    this.placeActive();
    this.changed();
  }

  /**
   * Shows Orbit's "this page crashed" page in the tab, with Reload, in place of a page whose
   * renderer went away.
   */
  public pageCrashed(entry: TabEntry, reason: string): void {
    if (entry.state.internalPage !== undefined || this.tabs.get(entry.state.id) !== entry) {
      return;
    }
    entry.state = {
      ...entry.state,
      isLoading: false,
      isAudible: false,
      error: {
        kind: PageErrorKind.Crashed,
        code: 0,
        description: reason,
        url: entry.state.error?.url ?? entry.state.url,
      },
    };
    this.placeActive();
    this.changed();
  }

  public pageFullScreen(entry: TabEntry, isFullScreen: boolean): void {
    if (isFullScreen && entry.state.id === this.activeId) {
      this.dependencies.events.fullScreenEntered();
    }
  }

  /**
   * Puts the tabs not looked at for a while to sleep: their pages are closed, freeing their memory,
   * and each loads again (with its back and forward list) when next shown. The tab showing, pinned
   * tabs, tabs playing sound, and pages holding typed text or using a camera, microphone or screen
   * are left alone, as are Orbit's own pages and error pages.
   * @param idleMs How long a tab must have gone unseen.
   * @returns Returns how many tabs went to sleep.
   */
  public sleepIdle(idleMs: number): number {
    const now: number = this.dependencies.now();
    let slept: number = 0;
    for (const [id, entry] of this.tabs) {
      const state: TabState = entry.state;
      const isResting: boolean =
        id !== this.activeId &&
        entry.pendingUrl === undefined &&
        !entry.isBusy &&
        !state.isPinned &&
        !state.isAudible &&
        state.internalPage === undefined &&
        state.error === undefined &&
        now - entry.lastShownAt >= idleMs;
      if (isResting && isWebUrl(state.url)) {
        this.sleep(entry);
        slept++;
      }
    }
    if (slept > 0) {
      this.changed();
    }
    return slept;
  }

  /**
   * A page holds something putting it to sleep would lose (text typed into it, a camera, microphone
   * or screen in use), until it goes to another page.
   * @param contentsId The page.
   */
  public pageBusy(contentsId: number): void {
    const id: TabId | undefined = this.tabForContents(contentsId);
    const entry: TabEntry | undefined = id === undefined ? undefined : this.tabs.get(id);
    if (entry !== undefined) {
      entry.isBusy = true;
    }
  }

  private sleep(entry: TabEntry): void {
    const history: TabHistory | undefined = entry.view.history();
    const sleeping: PageView = entry.view;
    sleeping.observe(new SilentPageViewObserver());
    sleeping.close();
    entry.view = this.dependencies.views.create();
    entry.view.setMuted(entry.state.isMuted);
    entry.view.observe(this.observerFor(entry));
    entry.pendingUrl = entry.state.url;
    entry.pendingHistory = history;
    entry.state = { ...entry.state, isLoading: false, isAudible: false };
  }

  /**
   * Counts a request the blocker stopped for a tab's page, for the shield by the address bar. The
   * window hears of the count a moment later, once for a burst of them.
   * @param contentsId The page.
   */
  public pageBlocked(contentsId: number): void {
    const id: TabId | undefined = this.tabForContents(contentsId);
    const entry: TabEntry | undefined = id === undefined ? undefined : this.tabs.get(id);
    if (entry === undefined) {
      return;
    }
    entry.state = { ...entry.state, blockedCount: entry.state.blockedCount + 1 };
    this.countTimer ??= setTimeout((): void => {
      this.countTimer = undefined;
      this.changed();
    }, countDelayMs);
  }

  /**
   * Notes whether a tab's page looks like an article, as its preload says once it has loaded, for
   * the address bar's reader view button.
   * @param contentsId The page.
   */
  public pageReaderable(contentsId: number, isReaderable: boolean): void {
    const id: TabId | undefined = this.tabForContents(contentsId);
    const entry: TabEntry | undefined = id === undefined ? undefined : this.tabs.get(id);
    if (entry === undefined || entry.state.isReaderable === isReaderable || entry.state.internalPage !== undefined) {
      return;
    }
    entry.state = { ...entry.state, isReaderable };
    this.changed();
  }

  public pageNavigationStarted(entry: TabEntry, url: string): void {
    // A new page's count starts again, and it holds nothing typed yet.
    entry.isBusy = false;
    if (entry.state.isReaderable === true) {
      entry.state = { ...entry.state, isReaderable: false };
    }
    if (entry.state.blockedCount !== 0) {
      entry.state = { ...entry.state, blockedCount: 0 };
    }
    if (entry.state.error !== undefined) {
      entry.state = { ...entry.state, error: undefined, url };
      this.placeActive();
      this.changed();
    }
  }

  public pageNavigated(entry: TabEntry, url: string): void {
    // What the page before sent while this one loaded isn't this page's to count. Nothing of this
    // page's is lost: it can only ask for something once it is in place, which is now.
    if (entry.state.blockedCount !== 0) {
      entry.state = { ...entry.state, blockedCount: 0 };
    }
    if (entry.state.internalPage === undefined) {
      this.applyZoom(entry, url);
      // Kept in the history now, not once it has loaded: the user may leave a slow page before that.
      // Its title isn't known yet, and follows.
      if (isWebUrl(url) && entry.recordedUrl !== url) {
        entry.recordedUrl = url;
        this.dependencies.history.visited(url, url);
      }
    }
  }

  public pageFound(entry: TabEntry, result: FoundInPage): void {
    this.dependencies.events.found({ tabId: entry.state.id, ...result });
  }

  public pageTargetUrl(entry: TabEntry, url: string): void {
    // A page in the background can still report the pointer leaving a link; only the tab showing
    // has a link under the pointer.
    if (entry.state.id === this.activeId) {
      this.dependencies.events.targetUrlChanged(url);
    }
  }

  public pageContextMenu(entry: TabEntry, request: PageContextMenuRequest): void {
    this.dependencies.events.contextMenuRequested(entry.state.id, request);
  }

  private record(entry: TabEntry, state: PageViewState): void {
    if (!isWebUrl(state.url) || entry.state.error !== undefined) {
      return;
    }
    if (entry.recordedUrl === state.url) {
      this.dependencies.history.titled(state.url, state.title);
    } else if (!state.isLoading) {
      // An address changed within the page. While loading, it may be one that never arrives.
      entry.recordedUrl = state.url;
      this.dependencies.history.visited(state.url, state.title);
    }
  }

  private changed(): BrowserState {
    const state: BrowserState = this.state;
    this.dependencies.events.changed(state);
    return state;
  }
}
