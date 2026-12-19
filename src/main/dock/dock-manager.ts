import type { PageBounds } from '@shared/browser/page-bounds';
import { TabCommand } from '@shared/browser/tab-command';
import type { AddDockAppRequest } from '@shared/dock/add-dock-app-request';
import { DockAppCommand } from '@shared/dock/dock-app-command';
import type { DockAppId } from '@shared/dock/dock-app-id';
import type { DockAppState } from '@shared/dock/dock-app-state';
import type { DockIconOptions } from '@shared/dock/dock-icon-options';
import { DockIconSource } from '@shared/dock/dock-icon-source';
import { DockUnreadSource } from '@shared/dock/dock-unread-source';
import type { DockPageBadge } from '@shared/dock/dock-page-badge';
import type { DockPageNotification } from '@shared/dock/dock-page-notification';
import type { DockState } from '@shared/dock/dock-state';
import type { MoveDockAppRequest } from '@shared/dock/move-dock-app-request';
import type { UpdateDockAppRequest } from '@shared/dock/update-dock-app-request';

import { nextZoomFactor } from '../browser/next-zoom-factor';
import type { PageViewState } from '../browser/page-view-state';
import { defaultDockUserAgent } from './default-dock-user-agent';
import type { CookieCopyResult } from './cookie-copy-result';
import type { CookieStore } from './cookie-store';
import { copyCookies } from './copy-cookies';
import { DockAppNotFoundError } from './dock-app-not-found-error';
import type { DockAppRecord } from './dock-app-record';
import type { DockEntry } from './dock-entry';
import type { DockPage } from './dock-page';
import { DockPageObserver } from './dock-page-observer';
import type { DockPageReports } from './dock-page-reports';
import type { DockServices } from './dock-services';
import type { DockSession } from './dock-session';
import { chooseDockIcons } from './icons/choose-dock-icons';
import type { DeclaredIcons } from './icons/declared-icons';
import type { IconCandidate } from './icons/icon-candidate';
import { parsePageIcons } from './icons/parse-page-icons';
import { readManifestIcons } from './icons/read-manifest-icons';
import { isOnSite } from './is-on-site';
import { parseTitleCount } from './parse-title-count';
import { summariseUnread } from './summarise-unread';
import type { UnreadSummary } from './unread-summary';

/**
 * The docked apps, shared by every window. Each app is one page in its own session that keeps
 * running in the background from launch, so it can count unread items and notify before it is
 * first shown. A window shows an app by reporting where its page goes; the page moves into that
 * window, and leaves any window that showed it before.
 */
export class DockManager implements DockPageReports {
  private entries: Array<DockEntry> = [];
  /** Which app each window is showing, by window id. */
  private readonly showing: Map<number, DockAppId> = new Map<number, DockAppId>();

  public constructor(private readonly services: DockServices) {}

  public get state(): DockState {
    const apps: ReadonlyArray<DockAppState> = this.entries.map((entry: DockEntry): DockAppState => this.stateOf(entry));
    const unmuted: ReadonlyArray<DockAppState> = apps.filter((app: DockAppState): boolean => !app.isMuted);
    return {
      apps,
      totalUnread: unmuted.reduce((total: number, app: DockAppState): number => total + app.unreadCount, 0),
    };
  }

  /** Starts every saved app. */
  public async start(): Promise<void> {
    const records: ReadonlyArray<DockAppRecord> = await this.services.store.list();
    this.entries = records.map((record: DockAppRecord): DockEntry => this.launch(record));
    for (const entry of this.entries) {
      entry.page.load(entry.record.homeUrl);
    }
    this.changed();
  }

  /**
   * Docks a site. When docking a tab, the app starts with a copy of the browser's cookies, so it is
   * signed in as the tab was; after that the two sessions are independent.
   * @param request The site.
   * @returns Returns the new app.
   */
  public async add(request: AddDockAppRequest): Promise<DockAppState> {
    const id: DockAppId = this.services.ids.take();
    const record: DockAppRecord = {
      id,
      name: request.name.trim(),
      homeUrl: request.homeUrl,
      iconUrl: request.iconUrl,
      iconSource: DockIconSource.AppIcon,
      partition: `persist:dock-${id}`,
      isMuted: false,
      userAgent: request.userAgent ?? defaultDockUserAgent(request.homeUrl),
      zoomFactor: 1,
      unreadSource: DockUnreadSource.Automatic,
    };
    await this.services.store.save(record, this.entries.length);
    const entry: DockEntry = this.launch(record);
    this.entries.push(entry);
    const browser: CookieStore | undefined = this.services.browserCookies();
    if (request.copyBrowserSignIn && browser !== undefined) {
      await this.copySignIn(browser, entry);
    }
    entry.page.load(record.homeUrl);
    if (record.iconUrl?.startsWith('https:') === true) {
      void this.cacheIcon(entry, record.iconUrl, false);
    }
    this.changed();
    return this.stateOf(entry);
  }

  public async update(request: UpdateDockAppRequest): Promise<DockState> {
    const entry: DockEntry = this.find(request.appId);
    const before: DockAppRecord = entry.record;
    const iconSource: DockIconSource = request.iconSource ?? before.iconSource;
    const takesSiteIcon: boolean = request.iconSource !== undefined && iconSource !== DockIconSource.Chosen;
    const record: DockAppRecord = {
      ...before,
      name: request.name?.trim() ?? before.name,
      homeUrl: request.homeUrl ?? before.homeUrl,
      isMuted: request.isMuted ?? before.isMuted,
      userAgent: request.userAgent ?? before.userAgent,
      unreadSource: request.unreadSource ?? before.unreadSource,
      iconSource,
      iconUrl: this.iconUrlAfter(before, iconSource, request.chosenIconUrl),
    };
    await this.save(entry, record);
    if (record.userAgent !== before.userAgent) {
      entry.session.setUserAgent(record.userAgent);
      entry.page.reload(false);
    }
    if (takesSiteIcon) {
      // Fetched now from the page as it is; should it be on another site, once a page on its own shows.
      entry.hasSiteIcon = false;
      this.refreshSiteIcon(entry, entry.pageState);
    }
    return this.changed();
  }

  /**
   * The icons an app's site offers now, for its settings: its sharp icon (as {@link DockIconSource.AppIcon}
   * would take) and its favicon, fetched as the dock fetches icons. Kept while the page shows the same
   * favicon, so asking again is instant.
   * @param appId The app.
   * @returns Returns the icons; none while the page is not on the app's own site or shows no favicon.
   */
  public async iconOptions(appId: DockAppId): Promise<DockIconOptions> {
    const entry: DockEntry = this.find(appId);
    const faviconUrl: string | undefined = entry.pageState.faviconUrl;
    if (faviconUrl === undefined || !isOnSite(entry.pageState.url, entry.record.homeUrl)) {
      return {};
    }
    if (entry.iconOptions?.faviconUrl !== faviconUrl) {
      entry.iconOptions = { faviconUrl, options: this.fetchIconOptions(entry, faviconUrl) };
    }
    const cached: Promise<DockIconOptions> = entry.iconOptions.options;
    const options: DockIconOptions = await cached;
    if (options.favicon === undefined && options.appIcon === undefined && entry.iconOptions.options === cached) {
      // Nothing came, perhaps for a moment; asking again tries again.
      entry.iconOptions = undefined;
    }
    return options;
  }

  public async move(request: MoveDockAppRequest): Promise<DockState> {
    const entry: DockEntry = this.find(request.appId);
    const others: Array<DockEntry> = this.entries.filter((candidate: DockEntry): boolean => candidate !== entry);
    others.splice(Math.min(request.toIndex, others.length), 0, entry);
    this.entries = others;
    await this.services.store.saveOrder(this.entries.map((candidate: DockEntry): DockAppId => candidate.record.id));
    return this.changed();
  }

  /** Signs an app out: clears its cookies, storage and caches, then opens its home page again. */
  public async signOut(appId: DockAppId): Promise<DockState> {
    const entry: DockEntry = this.find(appId);
    await entry.session.clear();
    entry.titleCount = 0;
    entry.badgeCount = 0;
    entry.hasBadgeFlag = false;
    entry.notificationCount = 0;
    entry.page.load(entry.record.homeUrl);
    return this.changed();
  }

  /** Removes an app, and everything its site stored on this computer. */
  public async remove(appId: DockAppId): Promise<DockState> {
    const entry: DockEntry = this.find(appId);
    this.entries = this.entries.filter((candidate: DockEntry): boolean => candidate !== entry);
    for (const [windowId, shown] of this.showing) {
      if (shown === appId) {
        this.showing.delete(windowId);
      }
    }
    entry.page.close();
    await this.services.store.remove(appId);
    try {
      await entry.session.clear();
    } catch (error: unknown) {
      this.services.logger.warn('dock', `Could not clear ${entry.record.name}'s storage: ${String(error)}`);
    }
    this.services.runtime.releaseSession(entry.session);
    return this.changed();
  }

  public run(appId: DockAppId, command: DockAppCommand): DockState {
    const entry: DockEntry = this.find(appId);
    switch (command) {
      case DockAppCommand.Back:
        entry.page.goBack();
        break;
      case DockAppCommand.Forward:
        entry.page.goForward();
        break;
      case DockAppCommand.Reload:
        entry.page.reload(false);
        break;
      case DockAppCommand.Home:
        entry.page.load(entry.record.homeUrl);
        break;
    }
    return this.state;
  }

  /**
   * Shows an app's page in a window at the bounds it reported, or hides it there. A window shows one
   * app at a time, and an app's page is in one window at a time.
   * @param windowId The window.
   * @param appId The app.
   * @param bounds Where its page goes; hidden bounds take it away.
   * @returns Returns the dock.
   */
  public place(windowId: number, appId: DockAppId, bounds: PageBounds): DockState {
    const entry: DockEntry = this.find(appId);
    const previous: DockAppId | undefined = this.showing.get(windowId);
    if (!bounds.isVisible || bounds.width <= 0 || bounds.height <= 0) {
      if (previous === appId) {
        entry.page.hide();
        entry.bounds = undefined;
        this.showing.delete(windowId);
      }
      return this.state;
    }
    if (previous !== undefined && previous !== appId) {
      this.entries.find((candidate: DockEntry): boolean => candidate.record.id === previous)?.page.hide();
    }
    for (const [otherId, shown] of this.showing) {
      if (shown === appId && otherId !== windowId) {
        this.showing.delete(otherId);
      }
    }
    if (entry.hostWindowId !== windowId) {
      entry.page.moveTo(windowId);
      entry.hostWindowId = windowId;
    }
    entry.page.show(bounds);
    entry.bounds = bounds;
    this.showing.set(windowId, appId);
    // Looking at the app is reading its notifications.
    entry.notificationCount = 0;
    return this.changed();
  }

  /**
   * Where the app a window shows is drawn.
   * @param windowId The window.
   * @returns Returns its bounds, or `undefined` when the window shows no app.
   */
  public shownIn(windowId: number): PageBounds | undefined {
    const appId: DockAppId | undefined = this.showing.get(windowId);
    return appId === undefined
      ? undefined
      : this.entries.find((entry: DockEntry): boolean => entry.record.id === appId)?.bounds;
  }

  /**
   * Runs a page command from the window's menus on the app it shows: zoom, reload, back and
   * forward. The rest are a browser tab's and do nothing here.
   * @param windowId The window.
   * @param command The command.
   * @returns Returns the app's zoom afterwards, or `undefined` when the window shows no app.
   */
  public runPageCommand(windowId: number, command: TabCommand): number | undefined {
    const appId: DockAppId | undefined = this.showing.get(windowId);
    const entry: DockEntry | undefined =
      appId === undefined
        ? undefined
        : this.entries.find((candidate: DockEntry): boolean => candidate.record.id === appId);
    if (entry === undefined) {
      return undefined;
    }
    switch (command) {
      case TabCommand.Back:
        entry.page.goBack();
        break;
      case TabCommand.Forward:
        entry.page.goForward();
        break;
      case TabCommand.Reload:
      case TabCommand.ReloadIgnoringCache:
        entry.page.reload(command === TabCommand.ReloadIgnoringCache);
        break;
      case TabCommand.Stop:
        entry.page.stop();
        break;
      case TabCommand.Print:
        entry.page.print();
        break;
      case TabCommand.ZoomIn:
      case TabCommand.ZoomOut:
        this.zoom(entry, nextZoomFactor(entry.record.zoomFactor, command === TabCommand.ZoomIn));
        break;
      case TabCommand.ZoomReset:
        this.zoom(entry, 1);
        break;
      default:
        break;
    }
    return entry.record.zoomFactor;
  }

  /** A window is closing: its apps keep running, in no window, until another shows them. */
  public windowClosing(windowId: number): void {
    this.showing.delete(windowId);
    for (const entry of this.entries) {
      if (entry.hostWindowId === windowId) {
        entry.page.moveTo(undefined);
        entry.hostWindowId = undefined;
      }
    }
  }

  /** Whether a page is one of the dock's, so its preload's messages may be read. */
  public isDockPage(contentsId: number): boolean {
    return this.entryForPage(contentsId) !== undefined;
  }

  /**
   * Shows a notification a docked app's page asked for, unless the app is muted. Clicking it brings
   * the app forward and tells the page.
   * @param contentsId The page.
   * @param notification What it asked to show.
   */
  public notify(contentsId: number, notification: DockPageNotification): void {
    const entry: DockEntry | undefined = this.entryForPage(contentsId);
    if (entry === undefined || entry.record.isMuted) {
      return;
    }
    if (!this.isShown(entry)) {
      entry.notificationCount++;
    }
    const appId: DockAppId = entry.record.id;
    this.services.notifier.show({
      title: notification.title === '' ? entry.record.name : notification.title,
      body: notification.body,
      isSilent: notification.isSilent,
      iconUrl: entry.record.iconUrl?.startsWith('data:') === true ? entry.record.iconUrl : undefined,
      onClick: (): void => {
        entry.page.clickNotification(notification.id);
        void this.open(appId);
      },
    });
    this.changed();
  }

  /**
   * Records the badge a docked app's page set.
   * @param contentsId The page.
   * @param badge The badge.
   */
  public setBadge(contentsId: number, badge: DockPageBadge): void {
    const entry: DockEntry | undefined = this.entryForPage(contentsId);
    if (entry === undefined) {
      return;
    }
    entry.badgeCount = badge.count ?? 0;
    entry.hasBadgeFlag = badge.count === undefined;
    if (badge.count === 0) {
      entry.notificationCount = 0;
    }
    this.changed();
  }

  /**
   * Brings an app forward in a window.
   * @param appId The app.
   */
  public async open(appId: DockAppId): Promise<void> {
    const entry: DockEntry = this.find(appId);
    await this.services.windows.bringForward(appId, entry.hostWindowId);
  }

  /**
   * Brings forward, in a window, the app whose page this is (its media player's sound, say).
   * @param contentsId The app's page.
   * @param windowId The window to show it in.
   */
  public async showPage(contentsId: number, windowId: number): Promise<void> {
    const entry: DockEntry | undefined = this.entryForPage(contentsId);
    if (entry !== undefined) {
      await this.services.windows.bringForward(entry.record.id, windowId);
    }
  }

  public dispose(): void {
    for (const entry of this.entries) {
      entry.page.close();
    }
    this.entries = [];
    this.showing.clear();
  }

  private launch(record: DockAppRecord): DockEntry {
    const session: DockSession = this.services.runtime.createSession(record.partition, record.name, record.userAgent);
    const page: DockPage = this.services.runtime.createPage(session);
    const entry: DockEntry = {
      record,
      session,
      page,
      pageState: {
        url: record.homeUrl,
        title: record.name,
        faviconUrl: undefined,
        isLoading: true,
        canGoBack: false,
        canGoForward: false,
        isAudible: false,
      },
      titleCount: 0,
      badgeCount: 0,
      hasBadgeFlag: false,
      notificationCount: 0,
      hostWindowId: undefined,
      bounds: undefined,
      isFetchingIcon: false,
      hasSiteIcon: false,
      iconOptions: undefined,
    };
    page.observe(
      new DockPageObserver(
        (state: PageViewState): void => {
          this.pageChanged(entry, state);
        },
        (url: string): void => {
          this.services.links.open(url).catch((error: unknown): void => {
            this.services.logger.warn('dock', `Could not open a link from ${entry.record.name}: ${String(error)}`);
          });
        },
        (): void => {
          // Chromium keeps zoom per site, so a page on another site starts at actual size again.
          entry.page.setZoomFactor(entry.record.zoomFactor);
        },
        this.services.logger,
      ),
    );
    return entry;
  }

  private zoom(entry: DockEntry, factor: number): void {
    entry.page.setZoomFactor(factor);
    entry.record = { ...entry.record, zoomFactor: factor };
    this.services.store.save(entry.record, this.entries.indexOf(entry)).catch((error: unknown): void => {
      this.services.logger.warn('dock', `Could not keep ${entry.record.name}'s zoom: ${String(error)}`);
    });
  }

  private pageChanged(entry: DockEntry, state: PageViewState): void {
    entry.pageState = state;
    const titleCount: number = parseTitleCount(state.title);
    if (titleCount === 0 && entry.titleCount > 0) {
      // The site says everything is read, so the notifications it sent are read too.
      entry.notificationCount = 0;
    }
    entry.titleCount = titleCount;
    this.refreshSiteIcon(entry, state);
    this.changed();
  }

  // An app with no icon takes the first one any page offers. Once a page on the app's own site shows,
  // its icon replaces that, once each launch: so an icon caught from a sign-in page on another site,
  // or from the tab the app was docked from, doesn't stick, and a site's new icon is picked up.
  // The user's choice decides which: the sharp icon, the favicon alone, or none for a chosen picture.
  private refreshSiteIcon(entry: DockEntry, state: PageViewState): void {
    if (state.faviconUrl === undefined || entry.hasSiteIcon || entry.record.iconSource === DockIconSource.Chosen) {
      return;
    }
    const isHomeSite: boolean = isOnSite(state.url, entry.record.homeUrl);
    if (isHomeSite || entry.record.iconUrl === undefined) {
      void this.cacheIcon(entry, state.faviconUrl, isHomeSite);
    }
  }

  // Keeps the site's icon, so the dock shows it at once on the next launch and without the network.
  // From a page on the app's own site, unless the user wants the favicon, a sharper icon than the
  // favicon is looked for first.
  private async cacheIcon(entry: DockEntry, url: string, isHomeSite: boolean): Promise<void> {
    const source: DockIconSource = entry.record.iconSource;
    if (entry.isFetchingIcon || source === DockIconSource.Chosen) {
      return;
    }
    entry.isFetchingIcon = true;
    try {
      const choices: ReadonlyArray<string> =
        isHomeSite && source === DockIconSource.AppIcon ? await this.iconChoices(entry, url) : [url];
      const iconUrl: string | undefined = await this.fetchFirstIcon(entry, choices, source);
      // The user may have chosen another icon, or removed the app, while it downloaded.
      if (iconUrl !== undefined && this.wantsIconFrom(entry, source)) {
        entry.hasSiteIcon = isHomeSite;
        if (iconUrl !== entry.record.iconUrl) {
          await this.save(entry, { ...entry.record, iconUrl });
          this.changed();
        }
      }
    } catch (error: unknown) {
      this.services.logger.debug('dock', `Could not fetch ${entry.record.name}'s icon: ${String(error)}`);
    } finally {
      entry.isFetchingIcon = false;
    }
    // The user chose the site's other icon meanwhile: that one is fetched now.
    if (this.entries.includes(entry) && entry.record.iconSource !== source) {
      this.refreshSiteIcon(entry, entry.pageState);
    }
  }

  // Both of the site's icons, each fetched as the dock would fetch it; the sharp one is left out
  // when the site has nothing better than its favicon.
  private async fetchIconOptions(entry: DockEntry, faviconUrl: string): Promise<DockIconOptions> {
    const [choices, favicon]: [ReadonlyArray<string>, string | undefined] = await Promise.all([
      this.iconChoices(entry, faviconUrl),
      this.fetchFirstIcon(entry, [faviconUrl], undefined),
    ]);
    const appIcon: string | undefined = await this.fetchFirstIcon(
      entry,
      choices.filter((choice: string): boolean => choice !== faviconUrl),
      undefined,
    );
    return {
      ...(favicon === undefined ? {} : { favicon }),
      ...(appIcon === undefined || appIcon === favicon ? {} : { appIcon }),
    };
  }

  // The icons the page and its manifest name, best first, then the favicon. Should the page have
  // left the app's site, or not answer, only the favicon.
  private async iconChoices(entry: DockEntry, faviconUrl: string): Promise<ReadonlyArray<string>> {
    try {
      const declared: DeclaredIcons | undefined = parsePageIcons(await entry.page.readIconLinks());
      if (declared === undefined || !isOnSite(declared.pageUrl, entry.record.homeUrl)) {
        return [faviconUrl];
      }
      const fromManifest: ReadonlyArray<IconCandidate> =
        declared.manifestUrl === undefined
          ? []
          : await readManifestIcons(
              declared.manifestUrl,
              declared.pageUrl,
              async (url: string): Promise<string | undefined> => entry.session.fetchManifest(url),
            );
      return chooseDockIcons({ ...declared, candidates: [...fromManifest, ...declared.candidates] }, faviconUrl);
    } catch (error: unknown) {
      this.services.logger.debug('dock', `Could not read ${entry.record.name}'s icons: ${String(error)}`);
      return [faviconUrl];
    }
  }

  // The first of the icons that downloads as a picture. For the dock's own icon (a source given), gives
  // up should the user choose another, or remove the app, meanwhile.
  private async fetchFirstIcon(
    entry: DockEntry,
    urls: ReadonlyArray<string>,
    source: DockIconSource | undefined,
  ): Promise<string | undefined> {
    for (const url of urls) {
      if (!this.entries.includes(entry) || (source !== undefined && entry.record.iconSource !== source)) {
        return undefined;
      }
      try {
        const iconUrl: string | undefined = await entry.session.fetchIcon(url);
        if (iconUrl !== undefined) {
          return iconUrl;
        }
      } catch (error: unknown) {
        this.services.logger.debug('dock', `Could not fetch ${entry.record.name}'s icon ${url}: ${String(error)}`);
      }
    }
    return undefined;
  }

  // The icon an app shows until the source the user chose sends its own. A chosen picture isn't the
  // site's, so it goes when the site's icon is asked for; the site's other icon stays until then.
  private iconUrlAfter(
    before: DockAppRecord,
    iconSource: DockIconSource,
    chosenIconUrl: string | undefined,
  ): string | undefined {
    if (iconSource === DockIconSource.Chosen) {
      return chosenIconUrl ?? before.iconUrl;
    }
    return before.iconSource === DockIconSource.Chosen ? undefined : before.iconUrl;
  }

  private wantsIconFrom(entry: DockEntry, source: DockIconSource): boolean {
    return this.entries.includes(entry) && entry.record.iconSource === source;
  }

  private async copySignIn(browser: CookieStore, entry: DockEntry): Promise<void> {
    try {
      const result: CookieCopyResult = await copyCookies(browser, entry.session);
      if (result.failed > 0) {
        this.services.logger.warn(
          'dock',
          `Docking ${entry.record.name}: ${String(result.failed)} of ${String(result.copied + result.failed)} cookies could not be copied.`,
        );
      }
    } catch (error: unknown) {
      this.services.logger.error('dock', `Docking ${entry.record.name}: could not copy the browser's cookies.`, error);
    }
  }

  private async save(entry: DockEntry, record: DockAppRecord): Promise<void> {
    await this.services.store.save(record, this.entries.indexOf(entry));
    entry.record = record;
  }

  private find(appId: DockAppId): DockEntry {
    const entry: DockEntry | undefined = this.entries.find(
      (candidate: DockEntry): boolean => candidate.record.id === appId,
    );
    if (entry === undefined) {
      throw new DockAppNotFoundError(appId);
    }
    return entry;
  }

  private entryForPage(contentsId: number): DockEntry | undefined {
    return this.entries.find((entry: DockEntry): boolean => entry.page.contentsId === contentsId);
  }

  private isShown(entry: DockEntry): boolean {
    return [...this.showing.values()].includes(entry.record.id);
  }

  private stateOf(entry: DockEntry): DockAppState {
    const unread: UnreadSummary = summariseUnread(entry, entry.record.unreadSource);
    const page: PageViewState = entry.pageState;
    return {
      id: entry.record.id,
      name: entry.record.name,
      homeUrl: entry.record.homeUrl,
      iconUrl: entry.record.iconUrl,
      iconSource: entry.record.iconSource,
      isMuted: entry.record.isMuted,
      userAgent: entry.record.userAgent,
      unreadSource: entry.record.unreadSource,
      unreadCount: unread.count,
      hasUnread: unread.hasUnread,
      url: page.url,
      title: page.title,
      isLoading: page.isLoading,
      canGoBack: page.canGoBack,
      canGoForward: page.canGoForward,
    };
  }

  private changed(): DockState {
    const state: DockState = this.state;
    const unmuted: ReadonlyArray<DockAppState> = state.apps.filter((app: DockAppState): boolean => !app.isMuted);
    this.services.badge.show(
      state.totalUnread,
      unmuted.some((app: DockAppState): boolean => app.hasUnread),
    );
    this.services.onChanged(state);
    return state;
  }
}
