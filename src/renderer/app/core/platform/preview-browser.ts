import type { BrowserPreferences } from '@shared/browser/browser-preferences';
import type { AddressMenuRequest } from '@shared/browser/address-menu-request';
import type { TabListing } from '@shared/browser/tab-listing';
import type { WindowTabRequest } from '@shared/browser/window-tab-request';
import type { DefaultBrowserState } from '@shared/browser/default-browser-state';
import type { SpellCheckOptions } from '@shared/browser/spell-check-options';
import type { BlockingExceptionRequest } from '@shared/browser/blocking-exception-request';
import { defaultBrowserPreferences } from '@shared/browser/default-browser-preferences';
import type { AnchorRequest } from '@shared/browser/anchor-request';
import { BookmarkFolderId } from '@shared/browser/bookmark-folder-id';
import { BookmarkKind } from '@shared/browser/bookmark-kind';
import type { BookmarkNode } from '@shared/browser/bookmark-node';
import type { BookmarkRequest } from '@shared/browser/bookmark-request';
import type { Bookmarks } from '@shared/browser/bookmarks';
import type { BookmarksListener } from '@shared/browser/bookmarks-listener';
import type { BrowserState } from '@shared/browser/browser-state';
import type { BrowserStateListener } from '@shared/browser/browser-state-listener';
import type { FindRequest } from '@shared/browser/find-request';
import type { FindResultListener } from '@shared/browser/find-result-listener';
import type { HistoryEntry } from '@shared/browser/history-entry';
import type { HistoryEntryRequest } from '@shared/browser/history-entry-request';
import type { HistoryQuery } from '@shared/browser/history-query';
import { InternalPage } from '@shared/browser/internal-page';
import { internalPageUrl } from '@shared/browser/internal-page-url';
import { isTabId } from '@shared/browser/is-tab-id';
import type { MoveBookmarkRequest } from '@shared/browser/move-bookmark-request';
import type { MoveTabRequest } from '@shared/browser/move-tab-request';
import type { NavigateRequest } from '@shared/browser/navigate-request';
import type { NewBookmarkFolderRequest } from '@shared/browser/new-bookmark-folder-request';
import type { NewBookmarkRequest } from '@shared/browser/new-bookmark-request';
import type { NewTabRequest } from '@shared/browser/new-tab-request';
import type { CookieSite } from '@shared/browser/cookie-site';
import type { PageArticle } from '@shared/web/page-article';
import type { TopSite } from '@shared/ipc/contracts/list-top-sites-contract';
import type { ShortcutChange, ShortcutChangeResult, ShortcutEntry, ShortcutPause } from '@shared/menus/shortcut-entry';
import type { TabDragOut, TabDrop } from '@shared/browser/tab-drag';
import type { PasswordImportResult } from '@shared/browser/password-import-result';
import type {
  OtherBrowserImportRequest,
  OtherBrowserImportResult,
  OtherBrowserProfile,
} from '@shared/browser/other-browser-profile';
import type { PasswordReveal } from '@shared/browser/password-reveal';
import type { SavedLogin } from '@shared/browser/saved-login';
import type { SavedLoginChange } from '@shared/browser/saved-login-change';
import type { SavedLoginRequest } from '@shared/browser/saved-login-request';
import type { CookieSiteRequest } from '@shared/browser/cookie-site-request';
import type { OpenWindowRequest } from '@shared/browser/open-window-request';
import type { PageBounds } from '@shared/browser/page-bounds';
import { parseInternalPage } from '@shared/browser/parse-internal-page';
import { resolveAddress } from '@shared/browser/resolve-address';
import type { ShellCommandEvent } from '@shared/browser/shell-command-event';
import type { ShellCommandListener } from '@shared/browser/shell-command-listener';
import type { SignInWindowState } from '@shared/browser/sign-in-window-state';
import type { SignInWindowStateListener } from '@shared/browser/sign-in-window-state-listener';
import type { SitePermissionEntry } from '@shared/browser/site-permission-entry';
import type { SitePermissionKey } from '@shared/browser/site-permission-key';
import type { SuggestRequest } from '@shared/browser/suggest-request';
import type { SuggestionListener } from '@shared/browser/suggestion-listener';
import type { TabAnchorRequest } from '@shared/browser/tab-anchor-request';
import { TabCommand } from '@shared/browser/tab-command';
import type { TabCommandRequest } from '@shared/browser/tab-command-request';
import type { TabId } from '@shared/browser/tab-id';
import type { TabRequest } from '@shared/browser/tab-request';
import type { TabState } from '@shared/browser/tab-state';
import { unlockedWindow } from '@shared/browser/unlocked-window';
import type { UpdateBookmarkRequest } from '@shared/browser/update-bookmark-request';
import type { WindowLock } from '@shared/browser/window-lock';
import { defaultSearchSettings } from '@shared/browser/default-search-settings';
import type { SearchSettings } from '@shared/browser/search-settings';
import { searchUrlOf } from '@shared/browser/search-url-of';
import type { BrowserLayout } from '@shared/browser/browser-layout';
import { defaultBrowserLayout } from '@shared/browser/default-browser-layout';
import { listUserAgentRules } from '@shared/browser/list-user-agent-rules';
import type { NeoImportRequest } from '@shared/browser/neo-import-request';
import type { NeoImportResult } from '@shared/browser/neo-import-result';
import { NeoImportStatus } from '@shared/browser/neo-import-status';
import { UserAgentPreset } from '@shared/browser/user-agent-preset';
import type { UserAgentRule } from '@shared/browser/user-agent-rule';
import type { UserAgentRuleEntry } from '@shared/browser/user-agent-rule-entry';
import type { UserAgentRuleHostRequest } from '@shared/browser/user-agent-rule-host-request';
import type { BrowserProfile } from '@shared/browser/profiles/browser-profile';
import { defaultProfileId } from '@shared/browser/profiles/default-profile-id';
import type { NewProfileRequest } from '@shared/browser/profiles/new-profile-request';
import type { ProfileChangeResult } from '@shared/browser/profiles/profile-change-result';
import { ProfileColor } from '@shared/browser/profiles/profile-color';
import type { ProfileRequest } from '@shared/browser/profiles/profile-request';
import type { ProfilesListener } from '@shared/browser/profiles/profiles-listener';
import type { ProfilesState } from '@shared/browser/profiles/profiles-state';
import type { SiteIcon } from '@shared/browser/site-icon';
import type { SiteIconsListener } from '@shared/browser/site-icons-listener';
import type { BrowserApi } from '@shared/ipc/browser-api';
import type { Unsubscribe } from '@shared/ipc/unsubscribe';
import type { Suggestion } from '@shared/popups/suggestion';
import { SuggestionKind } from '@shared/popups/suggestion-kind';

const home: string = 'https://duckduckgo.com/';

/**
 * In-memory browser for {@link PreviewOrbitBridge}: no pages are drawn, but the tab strip, address
 * bar, bookmarks and Orbit's own pages behave as they do in the app.
 */
export class PreviewBrowser implements BrowserApi {
  public lastBounds: PageBounds | undefined = undefined;
  public readonly history: Array<HistoryEntry> = [];
  public readonly opened: Array<OpenWindowRequest> = [];
  public profiles: ReadonlyArray<BrowserProfile> = [
    { id: defaultProfileId, name: 'Personal', color: ProfileColor.Blue },
  ];
  /** What the next change to the profiles is refused with. */
  public profileProblem: string | undefined = undefined;
  public readonly openedProfiles: Array<string> = [];
  private readonly profileListeners: Set<ProfilesListener> = new Set<ProfilesListener>();
  public searchSettings: SearchSettings = defaultSearchSettings;
  public preferences: BrowserPreferences = defaultBrowserPreferences;
  public blockingExceptions: ReadonlyArray<string> = [];
  public cookieSites: ReadonlyArray<CookieSite> = [];
  public cookieExceptions: ReadonlyArray<string> = [];
  public savedLogins: ReadonlyArray<SavedLogin> = [];
  public otherBrowsers: ReadonlyArray<OtherBrowserProfile> = [];
  /** What importing from another browser answers. */
  public otherBrowserResult: OtherBrowserImportResult = { bookmarks: 2, skippedBookmarks: 0, visits: 5 };
  public article: PageArticle | null = null;
  public topSites: ReadonlyArray<TopSite> = [];
  public shortcuts: ReadonlyArray<ShortcutEntry> = [];
  public readonly tabDrops: Array<TabDrop> = [];
  public readonly tabDragsOut: Array<TabDragOut> = [];
  public readonly droppedFiles: Array<string> = [];
  public readonly otherBrowserImports: Array<OtherBrowserImportRequest> = [];
  public readonly savedPasswords: Map<string, string> = new Map<string, string>();
  /** What `suggest` answers, when set; else a search for what was typed. */
  public suggestions: ReadonlyArray<Suggestion> | undefined = undefined;
  public defaultBrowser: DefaultBrowserState = { isDefault: false, canChange: true };
  public spellCheckOptions: SpellCheckOptions = {
    available: ['de-DE', 'en-GB', 'en-US', 'fr'],
    system: ['en-GB'],
    usesSystemChecker: false,
  };
  public userAgentRules: ReadonlyArray<UserAgentRule> = [];
  public layout: BrowserLayout = defaultBrowserLayout;
  public readonly neoImports: Array<NeoImportRequest> = [];
  /** What the next import from Neo answers. */
  public neoResult: NeoImportResult = {
    status: NeoImportStatus.Imported,
    folder: '/Users/you/Library/Application Support/Neo',
    bookmarks: 3,
    skippedBookmarks: 0,
    visits: 12,
    skippedVisits: 1,
    dockedApps: [{ name: 'Team chat', homeUrl: 'https://chat.example/', isMuted: false }],
  };
  public readonly shownMenus: Array<string> = [];

  private tabs: Array<TabState> = [];
  private activeTabId: TabId | undefined = undefined;
  private lock: WindowLock = unlockedWindow;
  private nextId: number = 1;
  private nextBookmark: number = 1;
  private bookmarks: Bookmarks = {
    root: { id: BookmarkFolderId.Root, kind: BookmarkKind.Folder, title: 'Bookmarks', url: undefined, children: [] },
  };
  private permissions: Array<SitePermissionEntry> = [];
  private readonly listeners: Set<BrowserStateListener> = new Set<BrowserStateListener>();
  private readonly bookmarkListeners: Set<BookmarksListener> = new Set<BookmarksListener>();
  private readonly siteIconListeners: Set<SiteIconsListener> = new Set<SiteIconsListener>();
  private siteIcons: ReadonlyArray<SiteIcon> = [];
  private readonly shellListeners: Set<ShellCommandListener> = new Set<ShellCommandListener>();
  private readonly suggestionListeners: Set<SuggestionListener> = new Set<SuggestionListener>();

  public async getState(): Promise<BrowserState> {
    if (this.tabs.length === 0) {
      this.open(home, undefined);
    }
    return Promise.resolve(this.state());
  }

  public async newTab(request: NewTabRequest): Promise<BrowserState> {
    if (request.input === undefined) {
      this.open(internalPageUrl(InternalPage.NewTab), InternalPage.NewTab);
    } else {
      const page: InternalPage | undefined = parseInternalPage(request.input);
      this.open(
        page === undefined ? resolveAddress(request.input, searchUrlOf(this.searchSettings)) : internalPageUrl(page),
        page,
      );
    }
    return Promise.resolve(this.changed());
  }

  public async closeTab(request: TabRequest): Promise<BrowserState> {
    if (!this.lock.lockTabs) {
      this.tabs = this.tabs.filter((tab: TabState): boolean => tab.id !== request.tabId);
      if (this.activeTabId === request.tabId) {
        this.activeTabId = this.tabs.at(-1)?.id;
      }
    }
    return Promise.resolve(this.changed());
  }

  public async proceedPastCertificate(_request: TabRequest): Promise<BrowserState> {
    return Promise.resolve(this.changed());
  }

  public async listEveryTab(): Promise<ReadonlyArray<TabListing>> {
    return Promise.resolve(
      this.tabs.map((tab: TabState): TabListing => ({
        windowId: 1,
        tabId: tab.id,
        title: tab.title,
        url: tab.url,
        faviconUrl: tab.faviconUrl,
        isThisWindow: true,
      })),
    );
  }

  public async showTabAnywhere(request: WindowTabRequest): Promise<void> {
    this.activeTabId = request.tabId;
    this.changed();
    await Promise.resolve();
  }

  public async activateTab(request: TabRequest): Promise<BrowserState> {
    this.activeTabId = request.tabId;
    return Promise.resolve(this.changed());
  }

  public async navigate(request: NavigateRequest): Promise<BrowserState> {
    const page: InternalPage | undefined = parseInternalPage(request.input);
    const url: string =
      page === undefined ? resolveAddress(request.input, searchUrlOf(this.searchSettings)) : internalPageUrl(page);
    this.update(request.tabId, (tab: TabState): TabState => ({
      ...tab,
      url,
      title: url,
      internalPage: page,
      error: undefined,
    }));
    return Promise.resolve(this.changed());
  }

  public async runCommand(request: TabCommandRequest): Promise<BrowserState> {
    switch (request.command) {
      case TabCommand.Pin:
      case TabCommand.Unpin:
        this.update(request.tabId, (tab: TabState): TabState => ({
          ...tab,
          isPinned: request.command === TabCommand.Pin,
        }));
        break;
      case TabCommand.Mute:
      case TabCommand.Unmute:
        this.update(request.tabId, (tab: TabState): TabState => ({
          ...tab,
          isMuted: request.command === TabCommand.Mute,
        }));
        break;
      default:
        break;
    }
    return Promise.resolve(this.changed());
  }

  public async setPageBounds(bounds: PageBounds): Promise<BrowserState> {
    this.lastBounds = bounds;
    return Promise.resolve(this.state());
  }

  public onStateChanged(listener: BrowserStateListener): Unsubscribe {
    return this.listen(this.listeners, listener);
  }

  public async moveTab(request: MoveTabRequest): Promise<BrowserState> {
    const moving: TabState | undefined = this.tabs.find((tab: TabState): boolean => tab.id === request.tabId);
    if (moving !== undefined && !this.lock.lockTabs) {
      const rest: Array<TabState> = this.tabs.filter((tab: TabState): boolean => tab.id !== request.tabId);
      rest.splice(Math.min(request.index, rest.length), 0, moving);
      this.tabs = rest;
    }
    return Promise.resolve(this.changed());
  }

  public async reopenClosedTab(): Promise<BrowserState> {
    return Promise.resolve(this.state());
  }

  public async showTabMenu(request: TabRequest): Promise<void> {
    this.shownMenus.push(`tab ${request.tabId}`);
    await Promise.resolve();
  }

  public async showAddressMenu(_request: AddressMenuRequest): Promise<void> {
    await Promise.resolve();
  }

  public async showBrowserMenu(_request: AnchorRequest): Promise<void> {
    this.shownMenus.push('browser');
    await Promise.resolve();
  }

  public async showAllTabsMenu(_request: AnchorRequest): Promise<void> {
    this.shownMenus.push('all-tabs');
    await Promise.resolve();
  }

  public async find(_request: FindRequest): Promise<void> {
    await Promise.resolve();
  }

  public async stopFind(_request: TabRequest): Promise<void> {
    await Promise.resolve();
  }

  public onFindResult(_listener: FindResultListener): Unsubscribe {
    return (): void => undefined;
  }

  public onShellCommand(listener: ShellCommandListener): Unsubscribe {
    return this.listen(this.shellListeners, listener);
  }

  /** Sends a command as the application menu would, for tests. */
  public sendShellCommand(event: ShellCommandEvent): void {
    for (const listener of this.shellListeners) {
      listener(event);
    }
  }

  public async suggest(request: SuggestRequest): Promise<ReadonlyArray<Suggestion>> {
    const text: string = request.input.trim();
    if (this.suggestions !== undefined) {
      return Promise.resolve(this.suggestions);
    }
    return Promise.resolve(
      text === ''
        ? []
        : [{ kind: SuggestionKind.Search, title: text, url: resolveAddress(text, searchUrlOf(this.searchSettings)) }],
    );
  }

  public async hideSuggestions(): Promise<void> {
    await Promise.resolve();
  }

  public onSuggestionChosen(listener: SuggestionListener): Unsubscribe {
    return this.listen(this.suggestionListeners, listener);
  }

  /** Chooses a suggestion as a click in its pop-up would, for tests. */
  public chooseSuggestion(suggestion: Suggestion): void {
    for (const listener of this.suggestionListeners) {
      listener(suggestion);
    }
  }

  public async openWindow(request: OpenWindowRequest): Promise<void> {
    this.opened.push(request);
    await Promise.resolve();
  }

  public async listProfiles(): Promise<ProfilesState> {
    return Promise.resolve({ profiles: this.profiles, currentId: defaultProfileId });
  }

  public async createProfile(request: NewProfileRequest): Promise<ProfileChangeResult> {
    return this.changeProfiles([...this.profiles, { id: `profile-${String(this.profiles.length)}`, ...request }]);
  }

  public async updateProfile(changed: BrowserProfile): Promise<ProfileChangeResult> {
    return this.changeProfiles(
      this.profiles.map((profile: BrowserProfile): BrowserProfile => (profile.id === changed.id ? changed : profile)),
    );
  }

  public async removeProfile(request: ProfileRequest): Promise<ProfileChangeResult> {
    return this.changeProfiles(this.profiles.filter((profile: BrowserProfile): boolean => profile.id !== request.id));
  }

  public async openProfileWindow(request: ProfileRequest): Promise<void> {
    this.openedProfiles.push(request.id);
    await Promise.resolve();
  }

  public onProfilesChanged(listener: ProfilesListener): Unsubscribe {
    return this.listen(this.profileListeners, listener);
  }

  private async changeProfiles(profiles: ReadonlyArray<BrowserProfile>): Promise<ProfileChangeResult> {
    const problem: string | undefined = this.profileProblem;
    if (problem === undefined) {
      this.profiles = profiles;
      const state: ProfilesState = await this.listProfiles();
      for (const listener of this.profileListeners) {
        listener(state);
      }
    }
    return { state: await this.listProfiles(), problem };
  }

  public async setWindowLock(lock: WindowLock): Promise<BrowserState> {
    this.lock = lock;
    return Promise.resolve(this.changed());
  }

  public async searchHistory(query: HistoryQuery): Promise<ReadonlyArray<HistoryEntry>> {
    const text: string = query.text.trim().toLowerCase();
    return Promise.resolve(
      this.history
        .filter(
          (entry: HistoryEntry): boolean => text === '' || `${entry.url} ${entry.title}`.toLowerCase().includes(text),
        )
        .filter((entry: HistoryEntry): boolean => query.before === undefined || entry.visitedAt < query.before)
        .slice(0, query.limit),
    );
  }

  public async removeHistoryEntry(request: HistoryEntryRequest): Promise<void> {
    const index: number = this.history.findIndex((entry: HistoryEntry): boolean => entry.id === request.id);
    if (index >= 0) {
      this.history.splice(index, 1);
    }
    await Promise.resolve();
  }

  public async clearHistory(): Promise<void> {
    this.history.length = 0;
    await Promise.resolve();
  }

  public async getBookmarks(): Promise<Bookmarks> {
    return Promise.resolve(this.bookmarks);
  }

  public async addBookmark(request: NewBookmarkRequest): Promise<Bookmarks> {
    return this.insert(request.parentId ?? BookmarkFolderId.Root, {
      id: `b${String(this.nextBookmark++)}`,
      kind: BookmarkKind.Bookmark,
      title: request.title === '' ? request.url : request.title,
      url: request.url,
      children: [],
    });
  }

  public async addBookmarkFolder(request: NewBookmarkFolderRequest): Promise<Bookmarks> {
    return this.insert(request.parentId, {
      id: `b${String(this.nextBookmark++)}`,
      kind: BookmarkKind.Folder,
      title: request.title,
      url: undefined,
      children: [],
    });
  }

  public async updateBookmark(request: UpdateBookmarkRequest): Promise<Bookmarks> {
    return this.changeBookmarks((node: BookmarkNode): BookmarkNode =>
      node.id === request.id ? { ...node, title: request.title, url: request.url ?? node.url } : node,
    );
  }

  public async moveBookmark(_request: MoveBookmarkRequest): Promise<Bookmarks> {
    return Promise.resolve(this.bookmarks);
  }

  public async removeBookmark(request: BookmarkRequest): Promise<Bookmarks> {
    const prune: (node: BookmarkNode) => BookmarkNode = (node: BookmarkNode): BookmarkNode => ({
      ...node,
      children: node.children.filter((child: BookmarkNode): boolean => child.id !== request.id).map(prune),
    });
    this.bookmarks = { root: prune(this.bookmarks.root) };
    return Promise.resolve(this.bookmarksChanged());
  }

  public async importBookmarks(): Promise<number> {
    return Promise.resolve(0);
  }

  public async exportBookmarks(): Promise<boolean> {
    return Promise.resolve(false);
  }

  public async editTabBookmark(request: TabAnchorRequest): Promise<void> {
    const tab: TabState | undefined = this.tabs.find((candidate: TabState): boolean => candidate.id === request.tabId);
    if (tab !== undefined) {
      await this.addBookmark({ title: tab.title, url: tab.url });
    }
  }

  public onBookmarksChanged(listener: BookmarksListener): Unsubscribe {
    return this.listen(this.bookmarkListeners, listener);
  }

  public async getSiteIcons(): Promise<ReadonlyArray<SiteIcon>> {
    return Promise.resolve(this.siteIcons);
  }

  public onSiteIconsChanged(listener: SiteIconsListener): Unsubscribe {
    return this.listen(this.siteIconListeners, listener);
  }

  /** Sets the kept site icons, as the main process would once it has them. */
  public setSiteIcons(icons: ReadonlyArray<SiteIcon>): void {
    this.siteIcons = icons;
    for (const listener of this.siteIconListeners) {
      listener(icons);
    }
  }

  public async listSitePermissions(): Promise<ReadonlyArray<SitePermissionEntry>> {
    return Promise.resolve(this.permissions);
  }

  public async setSitePermission(entry: SitePermissionEntry): Promise<ReadonlyArray<SitePermissionEntry>> {
    this.permissions = [
      ...this.permissions.filter(
        (candidate: SitePermissionEntry): boolean =>
          candidate.origin !== entry.origin || candidate.permission !== entry.permission,
      ),
      entry,
    ];
    return Promise.resolve(this.permissions);
  }

  public async removeSitePermission(key: SitePermissionKey): Promise<ReadonlyArray<SitePermissionEntry>> {
    this.permissions = this.permissions.filter(
      (candidate: SitePermissionEntry): boolean =>
        candidate.origin !== key.origin || candidate.permission !== key.permission,
    );
    return Promise.resolve(this.permissions);
  }

  public async clearBrowsingData(): Promise<void> {
    await Promise.resolve();
  }

  public async getSearchSettings(): Promise<SearchSettings> {
    return Promise.resolve(this.searchSettings);
  }

  public async updateSearchSettings(settings: SearchSettings): Promise<SearchSettings> {
    this.searchSettings = settings;
    return Promise.resolve(settings);
  }

  public async listBlockingExceptions(): Promise<ReadonlyArray<string>> {
    return Promise.resolve(this.blockingExceptions);
  }

  public async removeBlockingException(request: BlockingExceptionRequest): Promise<ReadonlyArray<string>> {
    this.blockingExceptions = this.blockingExceptions.filter((host: string): boolean => host !== request.host);
    return Promise.resolve(this.blockingExceptions);
  }

  public async showBlockingMenu(_request: AnchorRequest): Promise<void> {
    await Promise.resolve();
  }

  public async showSiteMenu(_request: AnchorRequest): Promise<void> {
    await Promise.resolve();
  }

  public async listSavedLogins(): Promise<ReadonlyArray<SavedLogin>> {
    return Promise.resolve(this.savedLogins);
  }

  public async revealSavedLogin(request: SavedLoginRequest): Promise<PasswordReveal> {
    const password: string | undefined = this.savedPasswords.get(request.id);
    return Promise.resolve(password === undefined ? { refusal: 'Not saved.' } : { password });
  }

  public async changeSavedLogin(change: SavedLoginChange): Promise<ReadonlyArray<SavedLogin>> {
    this.savedLogins = this.savedLogins.map((login: SavedLogin): SavedLogin =>
      login.id === change.id ? { ...login, username: change.username } : login,
    );
    if (change.password !== undefined) {
      this.savedPasswords.set(change.id, change.password);
    }
    return Promise.resolve(this.savedLogins);
  }

  public async removeSavedLogin(request: SavedLoginRequest): Promise<ReadonlyArray<SavedLogin>> {
    this.savedLogins = this.savedLogins.filter((login: SavedLogin): boolean => login.id !== request.id);
    return Promise.resolve(this.savedLogins);
  }

  public async importPasswords(): Promise<PasswordImportResult> {
    return Promise.resolve({ isCancelled: false, imported: 0, skipped: 0 });
  }

  public async listShortcuts(): Promise<ReadonlyArray<ShortcutEntry>> {
    return Promise.resolve(this.shortcuts);
  }

  public async changeShortcut(change: ShortcutChange): Promise<ShortcutChangeResult> {
    const taken: ShortcutEntry | undefined = this.shortcuts.find(
      (entry: ShortcutEntry): boolean => entry.id !== change.id && entry.accelerator === change.accelerator,
    );
    if (taken !== undefined && change.accelerator !== null && change.accelerator !== '') {
      return Promise.resolve({
        shortcuts: this.shortcuts,
        problem: `${change.accelerator} is already ${taken.label}.`,
      });
    }
    this.shortcuts = this.shortcuts.map((entry: ShortcutEntry): ShortcutEntry =>
      entry.id === change.id
        ? {
            ...entry,
            accelerator:
              change.accelerator === null
                ? entry.defaultAccelerator
                : change.accelerator === ''
                  ? undefined
                  : change.accelerator,
          }
        : entry,
    );
    return Promise.resolve({ shortcuts: this.shortcuts });
  }

  public isShortcutsPaused: boolean = false;

  public async pauseShortcuts(request: ShortcutPause): Promise<void> {
    this.isShortcutsPaused = request.isPaused;
    await Promise.resolve();
  }

  public async resetShortcuts(): Promise<ReadonlyArray<ShortcutEntry>> {
    this.shortcuts = this.shortcuts.map((entry: ShortcutEntry): ShortcutEntry => ({
      ...entry,
      accelerator: entry.defaultAccelerator,
    }));
    return Promise.resolve(this.shortcuts);
  }

  public async listTopSites(): Promise<ReadonlyArray<TopSite>> {
    return Promise.resolve(this.topSites);
  }

  public async startTabDrag(_request: TabRequest): Promise<void> {
    await Promise.resolve();
  }

  public async dropTab(request: TabDrop): Promise<void> {
    this.tabDrops.push(request);
    await Promise.resolve();
  }

  public async dragTabOut(request: TabDragOut): Promise<void> {
    this.tabDragsOut.push(request);
    await Promise.resolve();
  }

  public async openDroppedFile(file: File): Promise<void> {
    this.droppedFiles.push(file.name);
    await Promise.resolve();
  }

  public async readArticle(_request: TabRequest): Promise<PageArticle | null> {
    return Promise.resolve(this.article);
  }

  public async listOtherBrowsers(): Promise<ReadonlyArray<OtherBrowserProfile>> {
    return Promise.resolve(this.otherBrowsers);
  }

  public async importOtherBrowser(request: OtherBrowserImportRequest): Promise<OtherBrowserImportResult> {
    this.otherBrowserImports.push(request);
    return Promise.resolve(this.otherBrowserResult);
  }

  public async listCookieSites(): Promise<ReadonlyArray<CookieSite>> {
    return Promise.resolve(this.cookieSites);
  }

  public async clearCookieSite(request: CookieSiteRequest): Promise<ReadonlyArray<CookieSite>> {
    this.cookieSites = this.cookieSites.filter((each: CookieSite): boolean => each.site !== request.site);
    return Promise.resolve(this.cookieSites);
  }

  public async listCookieExceptions(): Promise<ReadonlyArray<string>> {
    return Promise.resolve(this.cookieExceptions);
  }

  public async removeCookieException(request: BlockingExceptionRequest): Promise<ReadonlyArray<string>> {
    this.cookieExceptions = this.cookieExceptions.filter((host: string): boolean => host !== request.host);
    return Promise.resolve(this.cookieExceptions);
  }

  public async getDefaultBrowser(): Promise<DefaultBrowserState> {
    return Promise.resolve(this.defaultBrowser);
  }

  public async makeDefaultBrowser(): Promise<DefaultBrowserState> {
    this.defaultBrowser = { ...this.defaultBrowser, isDefault: this.defaultBrowser.canChange };
    return Promise.resolve(this.defaultBrowser);
  }

  public async getSpellCheckOptions(): Promise<SpellCheckOptions> {
    return Promise.resolve(this.spellCheckOptions);
  }

  public async getPreferences(): Promise<BrowserPreferences> {
    return Promise.resolve(this.preferences);
  }

  public async updatePreferences(preferences: BrowserPreferences): Promise<BrowserPreferences> {
    this.preferences = preferences;
    return Promise.resolve(preferences);
  }

  public async importFromNeo(request: NeoImportRequest): Promise<NeoImportResult> {
    this.neoImports.push(request);
    return Promise.resolve(this.neoResult);
  }

  public async getLayout(): Promise<BrowserLayout> {
    return Promise.resolve(this.layout);
  }

  public async updateLayout(layout: BrowserLayout): Promise<BrowserLayout> {
    this.layout = layout;
    return Promise.resolve(layout);
  }

  public async listUserAgentRules(): Promise<ReadonlyArray<UserAgentRuleEntry>> {
    return Promise.resolve(this.userAgentLines());
  }

  public async setUserAgentRule(rule: UserAgentRule): Promise<ReadonlyArray<UserAgentRuleEntry>> {
    this.userAgentRules = [
      ...this.userAgentRules.filter((kept: UserAgentRule): boolean => kept.host !== rule.host),
      rule,
    ];
    return Promise.resolve(this.userAgentLines());
  }

  public async removeUserAgentRule(request: UserAgentRuleHostRequest): Promise<ReadonlyArray<UserAgentRuleEntry>> {
    this.userAgentRules = this.userAgentRules.filter((kept: UserAgentRule): boolean => kept.host !== request.host);
    return Promise.resolve(this.userAgentLines());
  }

  public async getSignInWindowState(): Promise<SignInWindowState> {
    return Promise.resolve({
      url: 'https://accounts.example.com/signin',
      origin: 'https://accounts.example.com',
      isSecure: true,
      title: 'Sign in',
      isLoading: false,
    });
  }

  public onSignInWindowStateChanged(_listener: SignInWindowStateListener): Unsubscribe {
    return (): void => undefined;
  }

  private async insert(parentId: string, node: BookmarkNode): Promise<Bookmarks> {
    return this.changeBookmarks((folder: BookmarkNode): BookmarkNode =>
      folder.id === parentId ? { ...folder, children: [...folder.children, node] } : folder,
    );
  }

  private async changeBookmarks(change: (node: BookmarkNode) => BookmarkNode): Promise<Bookmarks> {
    const walk: (node: BookmarkNode) => BookmarkNode = (node: BookmarkNode): BookmarkNode => {
      const changed: BookmarkNode = change(node);
      return { ...changed, children: changed.children.map(walk) };
    };
    this.bookmarks = { root: walk(this.bookmarks.root) };
    return Promise.resolve(this.bookmarksChanged());
  }

  private bookmarksChanged(): Bookmarks {
    for (const listener of this.bookmarkListeners) {
      listener(this.bookmarks);
    }
    return this.bookmarks;
  }

  private open(url: string, internalPage: InternalPage | undefined): void {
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
      isPinned: false,
      isAudible: false,
      isMuted: false,
      zoomFactor: 1,
      blockedCount: 0,
      internalPage,
      error: undefined,
    });
    this.activeTabId = id;
  }

  private update(tabId: TabId, change: (tab: TabState) => TabState): void {
    this.tabs = this.tabs.map((tab: TabState): TabState => (tab.id === tabId ? change(tab) : tab));
  }

  private listen<TListener>(listeners: Set<TListener>, listener: TListener): Unsubscribe {
    listeners.add(listener);
    return (): void => {
      listeners.delete(listener);
    };
  }

  private state(): BrowserState {
    return {
      tabs: [...this.tabs],
      activeTabId: this.activeTabId,
      isPrivate: false,
      lock: this.lock,
      canReopenClosedTab: false,
    };
  }

  private changed(): BrowserState {
    const state: BrowserState = this.state();
    for (const listener of this.listeners) {
      listener(state);
    }
    return state;
  }

  // As the browser lists them, with WhatsApp's built-in rule.
  private userAgentLines(): ReadonlyArray<UserAgentRuleEntry> {
    return listUserAgentRules([{ host: 'web.whatsapp.com', preset: UserAgentPreset.Chromium }], this.userAgentRules);
  }
}
