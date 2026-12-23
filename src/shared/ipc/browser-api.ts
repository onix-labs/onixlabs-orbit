import type { BrowserProfile } from '../browser/profiles/browser-profile';
import type { NewProfileRequest } from '../browser/profiles/new-profile-request';
import type { ProfileChangeResult } from '../browser/profiles/profile-change-result';
import type { ProfileRequest } from '../browser/profiles/profile-request';
import type { ProfilesListener } from '../browser/profiles/profiles-listener';
import type { ProfilesState } from '../browser/profiles/profiles-state';
import type { AnchorRequest } from '../browser/anchor-request';
import type { BookmarkRequest } from '../browser/bookmark-request';
import type { Bookmarks } from '../browser/bookmarks';
import type { BrowserLayout } from '../browser/browser-layout';
import type { BookmarksListener } from '../browser/bookmarks-listener';
import type { BrowserState } from '../browser/browser-state';
import type { CookieSite } from '../browser/cookie-site';
import type { PageArticle } from '../web/page-article';
import type { TabDragOut, TabDrop } from '../browser/tab-drag';
import type { TopSite } from './contracts/list-top-sites-contract';
import type { ShortcutChange, ShortcutChangeResult, ShortcutEntry, ShortcutPause } from '../menus/shortcut-entry';
import type { PasswordImportResult } from '../browser/password-import-result';
import type {
  OtherBrowserImportRequest,
  OtherBrowserImportResult,
  OtherBrowserProfile,
} from '../browser/other-browser-profile';
import type { PasswordReveal } from '../browser/password-reveal';
import type { SavedLogin } from '../browser/saved-login';
import type { SavedLoginChange } from '../browser/saved-login-change';
import type { SavedLoginRequest } from '../browser/saved-login-request';
import type { CookieSiteRequest } from '../browser/cookie-site-request';
import type { BrowserStateListener } from '../browser/browser-state-listener';
import type { FindRequest } from '../browser/find-request';
import type { FindResultListener } from '../browser/find-result-listener';
import type { HistoryEntry } from '../browser/history-entry';
import type { HistoryEntryRequest } from '../browser/history-entry-request';
import type { HistoryQuery } from '../browser/history-query';
import type { MoveBookmarkRequest } from '../browser/move-bookmark-request';
import type { NeoImportRequest } from '../browser/neo-import-request';
import type { NeoImportResult } from '../browser/neo-import-result';
import type { MoveTabRequest } from '../browser/move-tab-request';
import type { NavigateRequest } from '../browser/navigate-request';
import type { NewBookmarkFolderRequest } from '../browser/new-bookmark-folder-request';
import type { NewBookmarkRequest } from '../browser/new-bookmark-request';
import type { NewTabRequest } from '../browser/new-tab-request';
import type { OpenWindowRequest } from '../browser/open-window-request';
import type { PageBounds } from '../browser/page-bounds';
import type { ShellCommandListener } from '../browser/shell-command-listener';
import type { BrowserPreferences } from '../browser/browser-preferences';
import type { AddressMenuRequest } from '../browser/address-menu-request';
import type { TabListing } from '../browser/tab-listing';
import type { WindowTabRequest } from '../browser/window-tab-request';
import type { DefaultBrowserState } from '../browser/default-browser-state';
import type { SpellCheckOptions } from '../browser/spell-check-options';
import type { BlockingExceptionRequest } from '../browser/blocking-exception-request';
import type { SearchSettings } from '../browser/search-settings';
import type { SignInWindowState } from '../browser/sign-in-window-state';
import type { SignInWindowStateListener } from '../browser/sign-in-window-state-listener';
import type { SitePermissionEntry } from '../browser/site-permission-entry';
import type { SitePermissionKey } from '../browser/site-permission-key';
import type { SuggestRequest } from '../browser/suggest-request';
import type { SuggestionListener } from '../browser/suggestion-listener';
import type { TabAnchorRequest } from '../browser/tab-anchor-request';
import type { TabCommandRequest } from '../browser/tab-command-request';
import type { TabRequest } from '../browser/tab-request';
import type { UpdateBookmarkRequest } from '../browser/update-bookmark-request';
import type { UserAgentRule } from '../browser/user-agent-rule';
import type { UserAgentRuleEntry } from '../browser/user-agent-rule-entry';
import type { UserAgentRuleHostRequest } from '../browser/user-agent-rule-host-request';
import type { WindowLock } from '../browser/window-lock';
import type { SiteIcon } from '../browser/site-icon';
import type { SiteIconsListener } from '../browser/site-icons-listener';
import type { Suggestion } from '../popups/suggestion';
import type { Unsubscribe } from './unsubscribe';

/**
 * The browser of the window that asks: its tabs, and the history, bookmarks and site permissions
 * every window shares. Tab methods answer with the window's tabs as they now stand.
 */
export interface BrowserApi {
  getState(): Promise<BrowserState>;
  newTab(request: NewTabRequest): Promise<BrowserState>;
  closeTab(request: TabRequest): Promise<BrowserState>;
  activateTab(request: TabRequest): Promise<BrowserState>;
  /** Every tab tab search finds among, and showing one wherever it is. */
  listEveryTab(): Promise<ReadonlyArray<TabListing>>;
  showTabAnywhere(request: WindowTabRequest): Promise<void>;
  /** Carries on to a site whose certificate failed, for this session, where its error page allows. */
  proceedPastCertificate(request: TabRequest): Promise<BrowserState>;
  navigate(request: NavigateRequest): Promise<BrowserState>;
  runCommand(request: TabCommandRequest): Promise<BrowserState>;
  setPageBounds(bounds: PageBounds): Promise<BrowserState>;
  onStateChanged(listener: BrowserStateListener): Unsubscribe;
  moveTab(request: MoveTabRequest): Promise<BrowserState>;
  reopenClosedTab(): Promise<BrowserState>;
  showTabMenu(request: TabRequest): Promise<void>;
  showBrowserMenu(request: AnchorRequest): Promise<void>;
  /** Shows the address bar's right-click menu at the pointer. */
  showAddressMenu(request: AddressMenuRequest): Promise<void>;
  showAllTabsMenu(request: AnchorRequest): Promise<void>;
  find(request: FindRequest): Promise<void>;
  stopFind(request: TabRequest): Promise<void>;
  onFindResult(listener: FindResultListener): Unsubscribe;
  onShellCommand(listener: ShellCommandListener): Unsubscribe;
  suggest(request: SuggestRequest): Promise<ReadonlyArray<Suggestion>>;
  hideSuggestions(): Promise<void>;
  onSuggestionChosen(listener: SuggestionListener): Unsubscribe;
  openWindow(request: OpenWindowRequest): Promise<void>;
  /** The browser's profiles, and this window's own. */
  listProfiles(): Promise<ProfilesState>;
  createProfile(request: NewProfileRequest): Promise<ProfileChangeResult>;
  updateProfile(profile: BrowserProfile): Promise<ProfileChangeResult>;
  /** Deletes a profile with everything in it; ask the user first. */
  removeProfile(request: ProfileRequest): Promise<ProfileChangeResult>;
  /** Opens a new window in a profile. */
  openProfileWindow(request: ProfileRequest): Promise<void>;
  onProfilesChanged(listener: ProfilesListener): Unsubscribe;
  setWindowLock(lock: WindowLock): Promise<BrowserState>;
  searchHistory(query: HistoryQuery): Promise<ReadonlyArray<HistoryEntry>>;
  removeHistoryEntry(request: HistoryEntryRequest): Promise<void>;
  clearHistory(): Promise<void>;
  getBookmarks(): Promise<Bookmarks>;
  addBookmark(request: NewBookmarkRequest): Promise<Bookmarks>;
  addBookmarkFolder(request: NewBookmarkFolderRequest): Promise<Bookmarks>;
  updateBookmark(request: UpdateBookmarkRequest): Promise<Bookmarks>;
  moveBookmark(request: MoveBookmarkRequest): Promise<Bookmarks>;
  removeBookmark(request: BookmarkRequest): Promise<Bookmarks>;
  importBookmarks(): Promise<number>;
  importFromNeo(request: NeoImportRequest): Promise<NeoImportResult>;
  exportBookmarks(): Promise<boolean>;
  editTabBookmark(request: TabAnchorRequest): Promise<void>;
  onBookmarksChanged(listener: BookmarksListener): Unsubscribe;
  getSiteIcons(): Promise<ReadonlyArray<SiteIcon>>;
  onSiteIconsChanged(listener: SiteIconsListener): Unsubscribe;
  listSitePermissions(): Promise<ReadonlyArray<SitePermissionEntry>>;
  setSitePermission(entry: SitePermissionEntry): Promise<ReadonlyArray<SitePermissionEntry>>;
  removeSitePermission(key: SitePermissionKey): Promise<ReadonlyArray<SitePermissionEntry>>;
  clearBrowsingData(): Promise<void>;
  getSearchSettings(): Promise<SearchSettings>;
  updateSearchSettings(settings: SearchSettings): Promise<SearchSettings>;
  /** The browser's own preferences, such as what PDF links do. */
  getPreferences(): Promise<BrowserPreferences>;
  /** Whether Orbit is the computer's web browser, and making it so. */
  getDefaultBrowser(): Promise<DefaultBrowserState>;
  makeDefaultBrowser(): Promise<DefaultBrowserState>;
  /** The spell-check languages Orbit can offer, and the system's. */
  getSpellCheckOptions(): Promise<SpellCheckOptions>;
  /** The sites ad and tracker blocking is off for. */
  listBlockingExceptions(): Promise<ReadonlyArray<string>>;
  removeBlockingException(request: BlockingExceptionRequest): Promise<ReadonlyArray<string>>;
  /** Shows the shield's menu under its button. */
  showBlockingMenu(request: AnchorRequest): Promise<void>;
  /** Shows the padlock's menu under it: the connection and the site's cookies. */
  showSiteMenu(request: AnchorRequest): Promise<void>;
  /** The sites the browser keeps cookies for, and clearing one's cookies and stored data. */
  listCookieSites(): Promise<ReadonlyArray<CookieSite>>;
  clearCookieSite(request: CookieSiteRequest): Promise<ReadonlyArray<CookieSite>>;
  /** The saved sign-ins (never their passwords), showing one after Touch ID, changing and deleting. */
  listSavedLogins(): Promise<ReadonlyArray<SavedLogin>>;
  revealSavedLogin(request: SavedLoginRequest): Promise<PasswordReveal>;
  changeSavedLogin(change: SavedLoginChange): Promise<ReadonlyArray<SavedLogin>>;
  removeSavedLogin(request: SavedLoginRequest): Promise<ReadonlyArray<SavedLogin>>;
  /** Asks for a passwords file and imports it. */
  importPasswords(): Promise<PasswordImportResult>;
  /** The other browsers' profiles on this computer, and importing bookmarks and history from one. */
  listOtherBrowsers(): Promise<ReadonlyArray<OtherBrowserProfile>>;
  /** A tab's article, for reader view, or `null` when its page has none. */
  readArticle(request: TabRequest): Promise<PageArticle | null>;
  /** Tabs dragged between windows, and out of them into new ones, pages still running. */
  startTabDrag(request: TabRequest): Promise<void>;
  /** The pages visited most, for the new tab page. */
  listTopSites(): Promise<ReadonlyArray<TopSite>>;
  /** The keyboard shortcuts (Settings › Shortcuts): listed, changed (a clash refused), reset. */
  listShortcuts(): Promise<ReadonlyArray<ShortcutEntry>>;
  changeShortcut(change: ShortcutChange): Promise<ShortcutChangeResult>;
  resetShortcuts(): Promise<ReadonlyArray<ShortcutEntry>>;
  pauseShortcuts(request: ShortcutPause): Promise<void>;
  dropTab(request: TabDrop): Promise<void>;
  dragTabOut(request: TabDragOut): Promise<void>;
  /** Opens a web page file the user dropped on the tab strip, in a new tab. */
  openDroppedFile(file: File): Promise<void>;
  importOtherBrowser(request: OtherBrowserImportRequest): Promise<OtherBrowserImportResult>;
  /** The sites other sites' cookies are let through on. */
  listCookieExceptions(): Promise<ReadonlyArray<string>>;
  removeCookieException(request: BlockingExceptionRequest): Promise<ReadonlyArray<string>>;
  updatePreferences(preferences: BrowserPreferences): Promise<BrowserPreferences>;
  getLayout(): Promise<BrowserLayout>;
  updateLayout(layout: BrowserLayout): Promise<BrowserLayout>;
  listUserAgentRules(): Promise<ReadonlyArray<UserAgentRuleEntry>>;
  setUserAgentRule(rule: UserAgentRule): Promise<ReadonlyArray<UserAgentRuleEntry>>;
  removeUserAgentRule(request: UserAgentRuleHostRequest): Promise<ReadonlyArray<UserAgentRuleEntry>>;
  getSignInWindowState(): Promise<SignInWindowState>;
  onSignInWindowStateChanged(listener: SignInWindowStateListener): Unsubscribe;
}
