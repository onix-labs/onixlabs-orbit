import { randomUUID } from 'node:crypto';

import type { Bookmarks } from '@shared/browser/bookmarks';
import type { BrowserProfile } from '@shared/browser/profiles/browser-profile';
import { defaultProfileId } from '@shared/browser/profiles/default-profile-id';
import type { SiteIcon } from '@shared/browser/site-icon';
import { bookmarksChangedContract } from '@shared/ipc/contracts/bookmarks-changed-contract';
import { profilesChangedContract } from '@shared/ipc/contracts/profile-contracts';
import { siteIconsChangedContract } from '@shared/ipc/contracts/site-icons-changed-contract';
import type { BrowserState } from '@shared/browser/browser-state';
import { unlockedWindow } from '@shared/browser/unlocked-window';
import { BrowserWindow, type Session, session as sessions } from 'electron';

import { ElectronPopupParent } from '../popups/electron-popup-parent';
import { ElectronPopupSurfaceFactory } from '../popups/electron-popup-surface-factory';
import { PopupHost } from '../popups/popup-host';
import { WebSessionKind } from '../web/web-session-kind';
import type { BrowserWindowEntry } from './browser-window-entry';
import type { BrowserWindowsDependencies } from './browser-windows-dependencies';
import { ElectronPageViewFactory } from './electron-page-view-factory';
import type { ElectronPageView } from './electron-page-view';
import { TabNowPlayingControls } from './tab-now-playing-controls';
import type { ProfileBrowsing } from './profiles/profile-browsing';
import type { ProfileWindows } from './profiles/profile-windows';
import { AppCommand } from './menus/app-command';
import { MemoryZoomLevels } from './memory-zoom-levels';
import { NoHistoryRecorder } from './no-history-recorder';
import { MemorySitePermissionAnswers } from './permissions/memory-site-permission-answers';
import { PermissionGate } from './permissions/permission-gate';
import type { SavedTabs } from './saved-tabs';
import type { BrowserSessionState } from './session/browser-session-state';
import type { SavedWindow } from './session/saved-window';
import { TabManager } from './tab-manager';
import { BrowserCommands } from './window/browser-commands';
import { BrowserWindowController } from './window/browser-window-controller';
import type { BrowsingDataChoice } from './window/browsing-data-choice';
import { ControllerTabEvents } from './window/controller-tab-events';
import { ElectronClipboardWriter } from './window/electron-clipboard-writer';
import { ElectronWindowShell } from './window/electron-window-shell';
import { NoSiteIconRecorder } from './icons/no-site-icon-recorder';
import { PublishedShellEvents } from './window/published-shell-events';
import { CertificateGate } from './certificates/certificate-gate';
import { HttpsUpgrades } from './https-first/https-upgrades';
import type { MovingTab, WindowRequest } from './window-request';
import type { TabEntry } from './tab-entry';
import type { TabId } from '@shared/browser/tab-id';
import { NowPlayingSourceKind } from '@shared/media/now-playing-source-kind';
import type { MoveTarget } from './window/move-target';
import type { PageView } from './page-view';
import { TabCommand } from '@shared/browser/tab-command';
import { SitePermission } from '@shared/browser/site-permission';
import { writeFile } from 'node:fs/promises';
import type { TabListing } from '@shared/browser/tab-listing';
import type { TabState } from '@shared/browser/tab-state';
import type { WindowTabRequest } from '@shared/browser/window-tab-request';
import { isSamePage } from './is-same-page';
import { WindowRequests } from './window-requests';
import type { PageToSave } from './actions/page-to-save';
import type { SavedPage } from './actions/saved-page';

/** How often tabs are looked at for sleeping. */
const sleepCheckMs: number = 60_000;

/** How long a deleted profile's windows get to close. */
const closeWaitMs: number = 5_000;

/**
 * Every browser window: makes each one's tabs, pop-ups and (for private windows) session the
 * first time the window asks for its tabs, restores the last session into the windows opened at
 * start-up, and keeps the session up to date.
 *
 * Each window belongs to one browser profile for life, and is given only that profile's session,
 * bookmarks, history and answers. Tabs, tab search and moving tabs stay within a profile.
 */
export class BrowserWindows extends BrowserCommands implements ProfileWindows {
  private readonly entries: Map<number, BrowserWindowEntry> = new Map<number, BrowserWindowEntry>();
  private readonly privateWindows: Set<number> = new Set<number>();
  // What each window was opened for, from its request to its tabs: never a shared "next" field,
  // which two windows opened close together could swap.
  private readonly requests: WindowRequests = new WindowRequests();
  private isRestoring: boolean = false;
  private lastFocusedId: number | undefined = undefined;
  private sleepTimer: ReturnType<typeof setInterval> | undefined = undefined;

  public constructor(private readonly dependencies: BrowserWindowsDependencies) {
    super();
  }

  /** Starts adopting the windows the app opens. */
  public start(saved: BrowserSessionState | undefined): void {
    this.sleepTimer = setInterval((): void => {
      this.sleepIdleTabs();
    }, sleepCheckMs);
    this.sleepTimer.unref();
    // A window of a profile that has gone is dropped, never opened in another.
    const hasProfile: (window: SavedWindow) => boolean = (window: SavedWindow): boolean =>
      this.dependencies.profiles.has(window.profileId ?? defaultProfileId);
    this.requests.start((saved?.windows ?? []).filter(hasProfile));
    this.dependencies.recorder.restoreClosedWindows((saved?.closedWindows ?? []).filter(hasProfile));
    this.dependencies.windows.onOpened((window: BrowserWindow): void => {
      this.adopt(window);
    });
  }

  /** Writes the session and stops following changes (and recording visits), as the app quits. */
  public async quit(): Promise<void> {
    if (this.sleepTimer !== undefined) {
      clearInterval(this.sleepTimer);
    }
    // Pages still load while the windows close, after the database has gone.
    this.dependencies.profiles.stopRecording();
    await this.dependencies.recorder.quit();
  }

  /**
   * The window a request came from, making its tabs the first time it asks.
   * @param senderId The id of the window's page.
   * @returns Returns the window's controller.
   */
  public forSender(senderId: number): BrowserWindowController {
    const existing: BrowserWindowEntry | undefined = this.entries.get(senderId);
    if (existing !== undefined) {
      return existing.controller;
    }
    const window: BrowserWindow | undefined = BrowserWindow.getAllWindows().find(
      (candidate: BrowserWindow): boolean => candidate.webContents.id === senderId,
    );
    // Pop-ups and sign-in windows belong to another window and have no tabs of their own.
    if (window?.getParentWindow() !== null) {
      throw new Error('The request did not come from a browser window.');
    }
    return this.create(window).controller;
  }

  /**
   * The profile of the window a page is in: known from the moment the window opens, whether or not
   * it has asked for its tabs. A pop-up or child window's is its parent's.
   * @param senderId The id of the page.
   * @returns Returns the profile's id; the first profile's for a page in no known window.
   */
  public profileOf(senderId: number): string {
    const known: string | undefined =
      this.entries.get(senderId)?.controller.profileId ?? this.requests.profileOf(senderId);
    if (known !== undefined) {
      return known;
    }
    const parent: BrowserWindow | null | undefined = BrowserWindow.getAllWindows()
      .find((window: BrowserWindow): boolean => window.webContents.id === senderId)
      ?.getParentWindow();
    return parent === null || parent === undefined ? defaultProfileId : this.profileOf(parent.webContents.id);
  }

  /** What the profile of the window a page is in browses with. */
  public browsingOf(senderId: number): ProfileBrowsing {
    return this.dependencies.profiles.of(this.profileOf(senderId));
  }

  public listProfiles(): ReadonlyArray<BrowserProfile> {
    return this.dependencies.profiles.list;
  }

  public tellProfiles(): void {
    for (const id of this.windowIds()) {
      this.dependencies.events.publishTo(profilesChangedContract, id, {
        profiles: this.listProfiles(),
        currentId: this.profileOf(id),
      });
    }
  }

  /** Tells a profile's windows its bookmarks changed, and no other profile's. */
  public tellBookmarks(profileId: string, bookmarks: Bookmarks): void {
    for (const id of this.windowIds(profileId)) {
      this.dependencies.events.publishTo(bookmarksChangedContract, id, bookmarks);
    }
  }

  /** Tells a profile's windows its site icons changed, and no other profile's. */
  public tellSiteIcons(profileId: string, icons: ReadonlyArray<SiteIcon>): void {
    for (const id of this.windowIds(profileId)) {
      this.dependencies.events.publishTo(siteIconsChangedContract, id, icons);
    }
  }

  public async closeProfile(profileId: string): Promise<boolean> {
    this.requests.forgetProfile(profileId);
    const closing: ReadonlyArray<Promise<void>> = this.shellWindows()
      .filter((window: BrowserWindow): boolean => this.profileOf(window.webContents.id) === profileId)
      .map(
        async (window: BrowserWindow): Promise<void> =>
          new Promise<void>((resolve: () => void): void => {
            window.once('closed', resolve);
            window.close();
          }),
      );
    await Promise.race([
      Promise.all(closing),
      new Promise<void>((resolve: () => void): void => {
        setTimeout(resolve, closeWaitMs);
      }),
    ]);
    if (this.windowIds(profileId).length > 0) {
      return false;
    }
    this.dependencies.recorder.forgetProfile(profileId);
    return true;
  }

  /**
   * Opens a link another app handed Orbit, as a tab of the ordinary window used last: else of an
   * ordinary window that is open (whatever part it shows), else of a new one. Never a private
   * window's.
   * @param url The link, already checked.
   */
  public async openIncomingLink(url: string): Promise<void> {
    (await this.ordinaryToOpenIn()).openIncomingLink(url);
  }

  /**
   * Opens a link the user clicked in a docked app, as {@link openIncomingLink} does. When an ordinary
   * window's tab of that profile already shows the page, the user is asked first whether to switch to it or open
   * another tab; dismissing the question opens nothing.
   * @param url The link, already checked.
   */
  public async showLink(url: string): Promise<void> {
    const window: BrowserWindowController = await this.ordinaryToOpenIn();
    const open: { readonly controller: BrowserWindowController; readonly tab: TabState } | undefined =
      this.findOpenPage(url, window.profileId);
    if (open === undefined) {
      window.openIncomingLink(url);
      return;
    }
    switch (await window.askToReopen(open.tab)) {
      case 'switch':
        open.controller.showTab(open.tab.id);
        return;
      case 'new':
        window.openIncomingLink(url);
        return;
      case undefined:
        return;
    }
  }

  /**
   * Opens a page file the user opened (from Finder, the Dock or the command line) in a tab of an
   * ordinary window, as {@link openIncomingLink} does a link. Only this grants a file: its page, and
   * the files beside and below it, may load from then until Orbit quits (`LocalFileAccess`).
   * @param url The page's `file:` address, at its real path (`toLocalPageUrl`).
   * @returns Returns `false` when it isn't a file on this computer.
   */
  public async openLocalFile(url: string): Promise<boolean> {
    return this.openLocalFileIn(await this.ordinaryToOpenIn(), url);
  }

  /**
   * Opens a page file the user dropped on a window's tab strip in that window, granting it as
   * {@link openLocalFile} does.
   * @param target The window it was dropped on.
   * @param url The page's `file:` address, at its real path (`toLocalPageUrl`).
   * @returns Returns `false` when it isn't a file on this computer.
   */
  public openLocalFileIn(target: BrowserWindowController, url: string): boolean {
    if (!this.dependencies.localFiles.grant(url)) {
      return false;
    }
    target.openIncomingLink(url);
    return true;
  }

  /**
   * The tabs tab search finds among for a window: every ordinary window's of its profile, and its
   * own. A private window's tabs, or another profile's, are never listed in another window.
   * @param asking The window that asks.
   */
  public listEveryTab(asking: BrowserWindowController): ReadonlyArray<TabListing> {
    const windows: ReadonlyArray<BrowserWindowController> = [
      asking,
      ...this.ordinary().filter(
        (controller: BrowserWindowController): boolean =>
          controller !== asking && controller.profileId === asking.profileId,
      ),
    ];
    return windows.flatMap((controller: BrowserWindowController): ReadonlyArray<TabListing> =>
      controller.state.tabs.map((tab: TabState): TabListing => ({
        windowId: controller.shellContentsId,
        tabId: tab.id,
        title: tab.title,
        url: tab.url,
        faviconUrl: tab.faviconUrl,
        isThisWindow: controller === asking,
      })),
    );
  }

  /**
   * Shows a tab tab search found: in the asking window, or in an ordinary one of its
   * profile, never another private window's.
   * @param asking The window that asks.
   * @param request The tab and its window.
   */
  public showTabAnywhere(asking: BrowserWindowController, request: WindowTabRequest): void {
    const target: BrowserWindowController | undefined = this.entries.get(request.windowId)?.controller;
    if (target === undefined || (target !== asking && (target.isPrivate || target.profileId !== asking.profileId))) {
      return;
    }
    target.showTab(request.tabId);
  }

  /** Puts every window's tabs not looked at for a while to sleep, as the user chose. */
  public sleepIdleTabs(): void {
    const minutes: number = this.dependencies.sleepTabsAfterMinutes();
    if (minutes <= 0) {
      return;
    }
    for (const entry of this.entries.values()) {
      entry.controller.tabs.sleepIdle(minutes * 60_000);
    }
  }

  /** A page holds typed text or uses a camera, microphone or screen: it doesn't sleep. */
  public pageBusy(contentsId: number): void {
    this.controllerForPage(contentsId)?.tabs.pageBusy(contentsId);
  }

  /** The mouse's back or forward button was pressed in a tab's page. */
  public pageHistoryButton(contentsId: number, isBack: boolean): void {
    const controller: BrowserWindowController | undefined = this.controllerForPage(contentsId);
    const tabId: TabId | undefined = controller?.tabs.tabForContents(contentsId);
    if (controller !== undefined && tabId !== undefined) {
      controller.tabs.run(tabId, isBack ? TabCommand.Back : TabCommand.Forward);
    }
  }

  /** Notes whether a tab's page looks like an article. */
  public pageReaderable(contentsId: number, isReaderable: boolean): void {
    this.controllerForPage(contentsId)?.tabs.pageReaderable(contentsId, isReaderable);
  }

  /** Counts a request the blocker stopped for a tab's page. */
  public pageBlocked(contentsId: number, referrer: string): void {
    this.controllerForPage(contentsId)?.tabs.pageBlocked(contentsId, referrer);
  }

  /**
   * Tells every window's media player about a tab's page: a private window's to that window alone.
   * @param view The tab's page.
   * @param privateWindowId The private window it belongs to, or `undefined` for an ordinary one.
   */
  private followMedia(view: ElectronPageView, privateWindowId: number | undefined): void {
    this.dependencies.nowPlaying.register({
      contentsId: view.contentsId,
      kind: NowPlayingSourceKind.Tab,
      privateWindowId,
      controls: new TabNowPlayingControls(view, (contentsId: number): BrowserWindowController | undefined =>
        this.controllerForPage(contentsId),
      ),
    });
    view.followMedia(this.dependencies.nowPlaying);
  }

  /** The window whose tab (or sign-in window) shows a page. */
  public controllerForPage(contentsId: number): BrowserWindowController | undefined {
    for (const entry of this.entries.values()) {
      if (entry.controller.tabs.tabForContents(contentsId) !== undefined) {
        return entry.controller;
      }
    }
    return undefined;
  }

  public controllerForWindow(window: BrowserWindow): BrowserWindowController | undefined {
    return this.entries.get(window.webContents.id)?.controller;
  }

  /** Every ordinary window. Private windows are left out: agents never see them. */
  public ordinary(): ReadonlyArray<BrowserWindowController> {
    return [...this.entries.values()]
      .map((entry: BrowserWindowEntry): BrowserWindowController => entry.controller)
      .filter((controller: BrowserWindowController): boolean => !controller.isPrivate);
  }

  /**
   * Every private window. Only for reading the page a private window attaches to its own question,
   * never for agents to look through.
   */
  public privateOnes(): ReadonlyArray<BrowserWindowController> {
    return [...this.entries.values()]
      .map((entry: BrowserWindowEntry): BrowserWindowController => entry.controller)
      .filter((controller: BrowserWindowController): boolean => controller.isPrivate);
  }

  /** The ordinary window used last, if any. */
  public lastUsedOrdinary(): BrowserWindowController | undefined {
    const last: BrowserWindowEntry | undefined =
      this.lastFocusedId === undefined ? undefined : this.entries.get(this.lastFocusedId);
    if (last !== undefined && !last.controller.isPrivate) {
      return last.controller;
    }
    return this.ordinary().at(-1);
  }

  /** Opens an ordinary window and answers with its controller once its page has asked for tabs. */
  public async openOrdinary(): Promise<BrowserWindowController> {
    const window: BrowserWindow = await this.dependencies.windows.open('browser');
    return this.forSender(window.webContents.id);
  }

  /**
   * Carries out an application menu command in the window in use, opening one when there is none
   * and the command needs one.
   * @param command The command.
   * @param position The tab, for `ShowTab`.
   */
  public async runAppCommand(command: AppCommand, position: number): Promise<void> {
    if (command === AppCommand.ReopenClosedWindow) {
      this.reopenClosedWindow();
      return;
    }
    const focused: BrowserWindow | null = BrowserWindow.getFocusedWindow();
    const window: BrowserWindow | null = focused?.getParentWindow() ?? focused;
    const controller: BrowserWindowController | undefined =
      window === null ? this.lastUsed() : (this.controllerForWindow(window) ?? undefined);
    if (controller !== undefined) {
      await controller.runAppCommand(command, position);
      return;
    }
    const profileId: string = window === null ? defaultProfileId : this.profileOf(window.webContents.id);
    if (command === AppCommand.NewTab || command === AppCommand.NewWindow) {
      this.openWindow(false, profileId);
    } else if (command === AppCommand.NewPrivateWindow) {
      this.openWindow(true, profileId);
    }
  }

  public openWindow(isPrivate: boolean, profileId: string): void {
    void this.openQuietly({ isPrivate, profileId, url: undefined, saved: undefined });
  }

  /** Opens again the ordinary window closed last, with its tabs, as History › Reopen Closed Window does. */
  public reopenClosedWindow(): void {
    const saved: SavedWindow | undefined = this.dependencies.recorder.takeClosedWindow();
    if (saved !== undefined) {
      void this.openQuietly({
        isPrivate: false,
        profileId: saved.profileId ?? defaultProfileId,
        url: undefined,
        saved,
      });
    }
  }

  /**
   * Moves a tab, its page still running, out of its window into a new ordinary window (opened where
   * it was dropped, when dragged out). A window left with no tabs closes. Private windows' tabs never
   * move: each private window keeps its pages in a session of its own.
   * @param from The tab's window.
   * @param tabId The tab.
   * @param at Where on the screen it was dropped.
   * @returns Returns whether it moved.
   */
  public moveTabToNewWindow(
    from: BrowserWindowController,
    tabId: TabId,
    at?: { readonly x: number; readonly y: number },
  ): boolean {
    if (from.isPrivate || from.tabs.state.tabs.length < 2) {
      return false;
    }
    const entry: TabEntry | undefined = from.tabs.detach(tabId);
    if (entry === undefined) {
      return false;
    }
    let hasArrived: boolean = false;
    const moving: MovingTab = {
      entry,
      at,
      arrived: (): void => {
        hasArrived = true;
      },
    };
    void this.dependencies.windows
      .open('browser', {}, (window: BrowserWindow): void => {
        this.requests.prepare(window.webContents.id, {
          isPrivate: false,
          profileId: from.profileId,
          url: undefined,
          saved: undefined,
          moving,
        });
      })
      .catch((error: unknown): void => {
        this.dependencies.logger.warn('browser', 'Could not open a window for a tab; it stays.', error);
        if (!hasArrived) {
          from.tabs.adopt(entry);
        }
      });
    return true;
  }

  /**
   * Moves a tab, its page still running, from whichever ordinary window has it into another, at a
   * place in its strip, as a tab dragged onto another window's strip does. The window it leaves
   * closes when it has no tabs left. Never to or from a private window, or between profiles: the page
   * runs in its profile's session.
   * @param tabId The tab.
   * @param to The window it goes to.
   * @param index Where in the strip.
   * @returns Returns whether it moved.
   */
  public moveTabToWindow(tabId: TabId, to: BrowserWindowController, index?: number): boolean {
    const from: BrowserWindowController | undefined = [...this.entries.values()]
      .map((entry: BrowserWindowEntry): BrowserWindowController => entry.controller)
      .find((controller: BrowserWindowController): boolean => controller.tabs.tab(tabId) !== undefined);
    if (
      from === undefined ||
      from === to ||
      from.isPrivate ||
      to.isPrivate ||
      from.profileId !== to.profileId ||
      from.state.lock.lockTabs
    ) {
      return false;
    }
    const entry: TabEntry | undefined = from.tabs.detach(tabId);
    if (entry === undefined) {
      return false;
    }
    to.tabs.adopt(entry, index);
    if (from.tabs.state.tabs.length === 0) {
      void from.runAppCommand(AppCommand.CloseWindow, 0);
    }
    return true;
  }

  /** The other ordinary windows of its profile a tab of this window can move to, each named by its tab showing. */
  public windowsToMoveTo(asking: BrowserWindowController): ReadonlyArray<MoveTarget> {
    if (asking.isPrivate) {
      return [];
    }
    return [...this.entries.entries()].flatMap(([id, entry]: [number, BrowserWindowEntry]): Array<MoveTarget> => {
      const controller: BrowserWindowController = entry.controller;
      if (controller === asking || controller.isPrivate || controller.profileId !== asking.profileId) {
        return [];
      }
      const state: BrowserState = controller.state;
      const active: TabState | undefined = state.tabs.find((tab: TabState): boolean => tab.id === state.activeTabId);
      return [{ windowId: id, title: active?.title ?? 'Browser window' }];
    });
  }

  /** Moves a tab to one of {@link windowsToMoveTo}, at the end of its strip. */
  public moveTabToWindowId(tabId: TabId, windowId: number): boolean {
    const to: BrowserWindowController | undefined = this.entries.get(windowId)?.controller;
    return to !== undefined && this.moveTabToWindow(tabId, to);
  }

  public async savePage(view: PageView, title: string, isPdf: boolean): Promise<boolean> {
    // A file name from the page's title, without the characters file systems refuse.
    const name: string = `${
      title
        .replace(/[\\/:*?"<>|]+/g, ' ')
        .trim()
        .slice(0, 100) || 'Page'
    }.${isPdf ? 'pdf' : 'html'}`;
    const path: string | undefined = await this.dependencies.files.chooseToSave(
      isPdf ? 'Save as PDF' : 'Save Page As',
      name,
      [isPdf ? 'pdf' : 'html'],
      isPdf ? 'PDF' : 'Web page',
    );
    if (path === undefined) {
      return false;
    }
    if (isPdf) {
      await writeFile(path, await view.printToPdf());
    } else {
      await view.savePage(path, true);
    }
    return true;
  }

  public openUrlInNewWindow(url: string, isPrivate: boolean, profileId: string): void {
    void this.openQuietly({ isPrivate, profileId, url, saved: undefined });
  }

  public async importBookmarks(profileId: string): Promise<number> {
    return this.dependencies.profiles.of(profileId).bookmarkFiles.import();
  }

  public async exportBookmarks(profileId: string): Promise<boolean> {
    return this.dependencies.profiles.of(profileId).bookmarkFiles.export();
  }

  public async clearBrowsingData(choice: BrowsingDataChoice, profileId: string): Promise<void> {
    await this.dependencies.profiles.of(profileId).cleaner.clear(choice);
  }

  public async savePageToNotes(page: PageToSave): Promise<SavedPage> {
    return this.dependencies.handoff.articleToNotes(page);
  }

  public async saveLinkToNotes(title: string, url: string): Promise<string> {
    return this.dependencies.handoff.linkToNotes(title, url);
  }

  public async saveSelectionToNotes(title: string, url: string, selection: string): Promise<string> {
    return this.dependencies.handoff.selectionToNotes(title, url, selection);
  }

  public async addPageAsTodo(title: string, url: string): Promise<string> {
    return this.dependencies.handoff.toTodo(title, url);
  }

  private lastUsed(): BrowserWindowController | undefined {
    return this.lastFocusedId === undefined ? undefined : this.entries.get(this.lastFocusedId)?.controller;
  }

  // Orbit's own windows, without their pop-ups and sign-in windows.
  private shellWindows(): ReadonlyArray<BrowserWindow> {
    return BrowserWindow.getAllWindows().filter(
      (window: BrowserWindow): boolean => !window.isDestroyed() && window.getParentWindow() === null,
    );
  }

  private windowIds(profileId?: string): ReadonlyArray<number> {
    return this.shellWindows()
      .map((window: BrowserWindow): number => window.webContents.id)
      .filter((id: number): boolean => profileId === undefined || this.profileOf(id) === profileId);
  }

  private async openQuietly(request: WindowRequest): Promise<void> {
    if (!this.dependencies.profiles.has(request.profileId)) {
      return;
    }
    try {
      await this.dependencies.windows.open(
        'browser',
        request.isPrivate ? { private: '1' } : {},
        (window: BrowserWindow): void => {
          this.requests.prepare(window.webContents.id, request);
        },
      );
    } catch (error: unknown) {
      this.dependencies.logger.warn('browser', 'Could not open a window.', error);
    }
  }

  // Called for every window the app opens, before its page loads.
  private adopt(window: BrowserWindow): void {
    const id: number = window.webContents.id;
    const request: WindowRequest = this.requests.adopt(id);
    window.once('closed', (): void => {
      this.requests.forget(id);
    });
    if (request.isPrivate) {
      this.privateWindows.add(id);
      return;
    }
    const at: { readonly x: number; readonly y: number } | undefined = request.moving?.at;
    if (at !== undefined) {
      // A tab dragged out of a window opens its window where it was dropped.
      window.setPosition(Math.round(at.x) - 80, Math.max(0, Math.round(at.y) - 16));
    }
    const saved: SavedWindow | undefined = request.saved;
    if (saved?.placement !== undefined) {
      window.setBounds(saved.placement);
      if (saved.placement.isMaximized) {
        window.maximize();
      }
    }
    // The app opens one window; the rest of the last session's windows open after it.
    if (saved !== undefined && this.requests.hasSavedWindows && !this.isRestoring) {
      this.isRestoring = true;
      queueMicrotask((): void => {
        void this.openRestored();
      });
    }
  }

  private async openRestored(): Promise<void> {
    let saved: SavedWindow | undefined = this.requests.nextSaved();
    while (saved !== undefined) {
      await this.openQuietly({
        isPrivate: false,
        profileId: saved.profileId ?? defaultProfileId,
        url: undefined,
        saved,
      });
      saved = this.requests.nextSaved();
    }
  }

  private create(window: BrowserWindow): BrowserWindowEntry {
    const id: number = window.webContents.id;
    const request: WindowRequest = this.requests.take(id);
    const isPrivate: boolean = this.privateWindows.has(id);
    const profile: ProfileBrowsing = this.dependencies.profiles.of(request.profileId);
    const privateSession: PrivateSession | undefined = isPrivate ? this.makePrivateSession(profile) : undefined;
    const session: Session = privateSession?.session ?? profile.session;
    const shellEvents: PublishedShellEvents = new PublishedShellEvents(this.dependencies.events, id);
    const shell: ElectronWindowShell = new ElectronWindowShell(window);
    const popups: PopupHost = new PopupHost(
      new ElectronPopupSurfaceFactory(window, this.dependencies.windows, this.dependencies.events),
      new ElectronPopupParent(window),
    );
    this.dependencies.popupHosts.add(popups);
    // Made now rather than on first use, so the first menu opens without waiting for a page load.
    popups.prepare();
    const tabEvents: ControllerTabEvents = new ControllerTabEvents(shellEvents, (state: BrowserState): void => {
      this.record(id, state);
    });
    // A private window's choices to carry on past a certificate go with it.
    const certificates: CertificateGate = isPrivate ? new CertificateGate(profile.hsts) : profile.certificates;
    const upgrades: HttpsUpgrades = privateSession?.upgrades ?? profile.httpsUpgrades;
    const tabs: TabManager = new TabManager({
      views: new ElectronPageViewFactory(
        window,
        session,
        this.dependencies.userAgents,
        this.dependencies.signInWindows,
        {
          appLinks: isPrivate ? this.dependencies.privateAppLinks() : profile.appLinks,
          prompts: this.dependencies.prompts,
          certificates,
          popups: isPrivate ? this.dependencies.privatePopups() : profile.popupBlocker,
          // A private window never shows local files.
          localFiles: isPrivate ? undefined : this.dependencies.localFiles,
        },
        this.dependencies.logger,
        (view: ElectronPageView): void => {
          this.followMedia(view, isPrivate ? id : undefined);
        },
      ),
      ids: this.dependencies.ids,
      homePage: this.dependencies.homePage,
      newTabUrl: this.dependencies.newTabUrl,
      searchUrl: this.dependencies.searchUrl,
      events: tabEvents,
      history: isPrivate ? new NoHistoryRecorder() : profile.recorder,
      zoom: isPrivate ? new MemoryZoomLevels() : profile.zoom,
      siteIcons: isPrivate ? new NoSiteIconRecorder() : profile.siteIcons,
      isPrivate,
      certificates,
      upgrades,
      now: Date.now,
      searchShortcuts: this.dependencies.searchShortcuts,
    });
    const controller: BrowserWindowController = new BrowserWindowController({
      shell,
      tabs,
      popups,
      events: shellEvents,
      bookmarks: profile.bookmarks,
      suggestions: profile.suggestions,
      clipboard: new ElectronClipboardWriter(),
      commands: this,
      dockedPages: this.dependencies.dockedPages,
      blocking: profile.blocking,
      site: profile.siteControls(session, isPrivate),
      searchUrl: this.dependencies.searchUrl,
      isPrivate,
      profileId: profile.id,
      isPackaged: this.dependencies.isPackaged,
      developerTools: this.dependencies.developerTools,
      platform: this.dependencies.platform,
    });
    tabEvents.controller = controller;
    const entry: BrowserWindowEntry = { window, controller, popups, privateSession: privateSession?.session };
    this.entries.set(id, entry);
    this.lastFocusedId = id;
    const { saved, url } = request;
    if (saved !== undefined && !isPrivate) {
      tabs.restoreOnStart({ tabs: saved.tabs, activeIndex: saved.activeIndex });
      tabs.restoreClosedTabs(saved.closedTabs ?? []);
      controller.setLock(saved.lock ?? unlockedWindow);
    }
    if (url !== undefined) {
      tabs.restoreOnStart({ tabs: [{ url, title: url, isPinned: false }], activeIndex: 0 });
    }
    if (request.moving !== undefined && !isPrivate) {
      tabs.adopt(request.moving.entry);
      request.moving.arrived();
    }
    this.watch(entry, id);
    return entry;
  }

  private watch(entry: BrowserWindowEntry, id: number): void {
    const { window, controller, popups, privateSession } = entry;
    window.on('focus', (): void => {
      this.lastFocusedId = id;
    });
    const placed: () => void = (): void => {
      this.record(id, controller.state);
    };
    window.on('resize', placed);
    window.on('move', placed);
    // The mouse's back and forward buttons (Windows and Linux), and a swipe on the trackpad (the
    // Mac's three-finger swipe; Electron hears no two-finger one).
    window.on('app-command', (_event: Electron.Event, command: string): void => {
      if (command === 'browser-backward' || command === 'browser-forward') {
        controller.goInHistory(command === 'browser-backward');
      }
    });
    window.on('swipe', (_event: Electron.Event, direction: string): void => {
      if (direction === 'left' || direction === 'right') {
        controller.goInHistory(direction === 'left');
      }
    });
    window.once('closed', (): void => {
      this.entries.delete(id);
      this.privateWindows.delete(id);
      popups.dispose();
      this.dependencies.popupHosts.remove(popups);
      controller.tabs.dispose();
      if (!controller.isPrivate) {
        this.dependencies.recorder.closed(id);
      }
      if (privateSession !== undefined) {
        // Downloads drop the window's in-memory history when they hear it has gone.
        this.dependencies.webSessions.unregister(privateSession);
        void this.forget(privateSession);
      }
      if (this.lastFocusedId === id) {
        this.lastFocusedId = undefined;
      }
    });
  }

  private record(id: number, state: BrowserState): void {
    const entry: BrowserWindowEntry | undefined = this.entries.get(id);
    if (entry === undefined || entry.controller.isPrivate || state.tabs.length === 0) {
      return;
    }
    const snapshot: SavedTabs = entry.controller.snapshot();
    this.dependencies.recorder.update(id, {
      placement: new ElectronWindowShell(entry.window).placement(),
      tabs: snapshot.tabs,
      activeIndex: snapshot.activeIndex,
      lock: state.lock,
      closedTabs: entry.controller.tabs.closedTabs,
      profileId: entry.controller.profileId,
    });
  }

  // An ordinary window's tab showing the page in a profile, the window used last first. Private
  // windows' tabs are never offered.
  private findOpenPage(
    url: string,
    profileId: string,
  ): { readonly controller: BrowserWindowController; readonly tab: TabState } | undefined {
    const last: BrowserWindowController | undefined = this.lastUsedOrdinary();
    const windows: ReadonlyArray<BrowserWindowController> = [
      ...(last === undefined ? [] : [last]),
      ...this.ordinary().filter((controller: BrowserWindowController): boolean => controller !== last),
    ].filter((controller: BrowserWindowController): boolean => controller.profileId === profileId);
    for (const controller of windows) {
      const tab: TabState | undefined = controller.state.tabs.find((candidate: TabState): boolean =>
        isSamePage(candidate.url, url),
      );
      if (tab !== undefined) {
        return { controller, tab };
      }
    }
    return undefined;
  }

  // The ordinary window used last, else an ordinary window that is open (whatever part it shows),
  // else a new one. Never a private window.
  private async ordinaryToOpenIn(): Promise<BrowserWindowController> {
    let controller: BrowserWindowController | undefined = this.lastUsedOrdinary();
    if (controller === undefined) {
      const open: BrowserWindow | undefined = BrowserWindow.getAllWindows().find(
        (window: BrowserWindow): boolean =>
          !window.isDestroyed() && window.getParentWindow() === null && !this.privateWindows.has(window.webContents.id),
      );
      controller = open === undefined ? await this.openOrdinary() : this.forSender(open.webContents.id);
    }
    return controller;
  }

  // A private window's session lives in memory only (no `persist:` prefix), and is cleared when the
  // window closes in case Chromium keeps anything until the app quits.
  private makePrivateSession(profile: ProfileBrowsing): PrivateSession {
    const session: Session = sessions.fromPartition(`orbit-private-${randomUUID()}`);
    // Its choice to open a site over plain `http:` goes with it.
    const upgrades: HttpsUpgrades = new HttpsUpgrades();
    this.dependencies.sessionSetup.apply(session, {
      // A private window asks about the location every time.
      gate: new PermissionGate(
        new MemorySitePermissionAnswers(),
        this.dependencies.prompter,
        new Set<SitePermission>([SitePermission.Location]),
      ),
      upgrades,
      hsts: undefined,
      cookies: profile.cookies,
      isAllowedSite: (host: string): boolean => profile.blockingExceptions.has(host),
    });
    this.dependencies.webSessions.register({ session, kind: WebSessionKind.Private, label: 'Private window' });
    return { session, upgrades };
  }

  private async forget(session: Session): Promise<void> {
    try {
      await Promise.all([session.clearStorageData(), session.clearCache()]);
    } catch (error: unknown) {
      this.dependencies.logger.warn('browser', 'Could not clear a private window’s data.', error);
    }
  }
}

/** A private window's own session, and its own record of sites opened over plain `http:`. */
interface PrivateSession {
  readonly session: Session;
  readonly upgrades: HttpsUpgrades;
}
