import { release } from 'node:os';
import { join } from 'node:path';

import { app, BrowserWindow, session as sessions, type WebContents, webContents } from 'electron';

import type { FeatureContext } from '../app/feature-context';
import { FeatureModule } from '../app/feature-module';
import type { PageMessage } from '../ipc/page-message';
import { BrowserHandlers } from '../ipc/handlers/browser-handlers';
import { PopupHandlers } from '../ipc/handlers/popup-handlers';
import { ElectronMenuCommandSender } from '../menus/electron-menu-command-sender';
import { PopupHosts } from '../popups/popup-hosts';
import type { WindowMenusSlot } from '../popups/window-menus-slot';
import type { Migration } from '../storage/migration';
import type { WebSessionEntry } from '../web/web-session-entry';
import { WebSessionKind } from '../web/web-session-kind';
import { getSiteIconsContract } from '@shared/ipc/contracts/get-site-icons-contract';
import { pagePasskeyDeclinedContract } from '@shared/ipc/contracts/page-passkey-declined-contract';
import { pageTextContract } from '@shared/ipc/contracts/page-text-contract';
import { NewTabShows } from '@shared/models/new-tab-shows';
import type { Bookmarks } from '@shared/browser/bookmarks';
import type { PageText } from '@shared/browser/page-text';
import type { SearchSettings } from '@shared/browser/search-settings';
import type { SearchShortcut } from '@shared/browser/search-shortcut';
import type { MenuCommand } from '@shared/menus/menu-command';
import { pageActivatedContract } from '@shared/ipc/contracts/page-activated-contract';
import type { BrowserProfile } from '@shared/browser/profiles/browser-profile';
import { defaultProfileId } from '@shared/browser/profiles/default-profile-id';
import { BrowserProfiles } from './profiles/browser-profiles';
import type { ProfileBrowsing } from './profiles/profile-browsing';
import { ProfileBrowsingFactory } from './profiles/profile-browsing-factory';
import { ProfileHandlers } from './profiles/profile-handlers';
import { ProfileStore } from './profiles/profile-store';
import { removeLeftoverProfileFolders } from './profiles/remove-leftover-profile-folders';
import { MemoryPopupSites } from './popup-blocking/memory-popup-sites';
import { PopupBlocker } from './popup-blocking/popup-blocker';
import { SiteDataHandlers } from './cookies/site-data-handlers';
import { PageArticleReader } from '../web/page-article/page-article-reader';
import { ElectronPageArticleSender } from '../web/page-article/electron-page-article-sender';
import { pageArticleContract, pageReaderableContract } from '@shared/ipc/contracts/page-article-contracts';
import { readArticleContract } from '@shared/ipc/contracts/read-article-contract';
import { openDroppedFileContract } from '@shared/ipc/contracts/open-dropped-file-contract';
import type { DroppedFile } from '@shared/browser/dropped-file';
import { dragTabOutContract, dropTabContract, startTabDragContract } from '@shared/ipc/contracts/tab-drag-contracts';
import type { TabDragOut, TabDrop } from '@shared/browser/tab-drag';
import { TabDrags } from './window/tab-drags';
import { LocationSupply } from './location/location-supply';
import { ElectronLocationOverride } from './location/electron-location-override';
import { WindowLocationNotices } from './location/window-location-notices';
import {
  FixedLocationProvider,
  HelperLocationProvider,
  type LocationProvider,
  UnavailableLocationProvider,
} from './location/location-provider';
import { type ClientCertificate, ClientCertificateChooser } from './certificates/client-certificate-chooser';
import { listTopSitesContract, type TopSite } from '@shared/ipc/contracts/list-top-sites-contract';
import { onePagePerSite } from './history/one-page-per-site';
import type { VisitedPage } from './history/visited-page';
import type { NowPlaying } from '../media/now-playing';
import { NowPlayingHandlers } from '../media/now-playing-handlers';
import { pageHistorySwipeContract } from '@shared/ipc/contracts/page-history-swipe-contract';
import { type PageHistoryButton, pageHistoryButtonContract } from '@shared/ipc/contracts/page-history-button-contract';
import type { PageArticle } from '@shared/web/page-article';
import type { PageArticleAnswer, PageReaderable } from '@shared/web/page-article-schema';
import type { TabRequest } from '@shared/browser/tab-request';
import type { IpcInvocation } from '../ipc/ipc-invocation';
import { importOtherBrowserContract, listOtherBrowsersContract } from '@shared/ipc/contracts/other-browser-contracts';
import type {
  OtherBrowserImportRequest,
  OtherBrowserImportResult,
  OtherBrowserProfile,
} from '@shared/browser/other-browser-profile';
import type { LoginStore } from './passwords/login-store';
import type { PasswordManager } from './passwords/password-manager';
import { WindowPasswordPrompter } from './passwords/window-password-prompter';
import { ElectronLoginPages } from './passwords/electron-login-pages';
import { PasswordHandlers } from './passwords/password-handlers';
import { TestUserCheck, TouchIdUserCheck } from './passwords/user-check';
import {
  pageSignInFocusedContract,
  pageSignInSettledContract,
  pageSignInSubmittedContract,
} from '@shared/ipc/contracts/page-sign-in-contracts';
import type { SignInFieldBox, SignInSubmission } from '@shared/browser/sign-in-form-messages';
import { WindowPopupNotifier } from './popup-blocking/window-popup-notifier';
import { ContentBlocker } from './blocking/content-blocker';
import { ElectronFilterListFetcher } from './blocking/electron-filter-list-fetcher';
import { filterListSources } from './blocking/filter-list-sources';
import { FilterListUpdater } from './blocking/filter-list-updater';
import { NodeFilterListFiles } from './blocking/node-filter-list-files';
import { WorkerFilterEngineBuilder } from './blocking/worker-filter-engine-builder';
import { BrowserPreferencesStore } from './preferences/browser-preferences-store';
import type { BrowserPreferences } from '@shared/browser/browser-preferences';
import { AppLinkGate } from './app-links/app-link-gate';
import type { AppLinksSlot } from './app-links/app-links-slot';
import { ElectronAppLauncher } from './app-links/electron-app-launcher';
import { MemoryAppLinkAnswers } from './app-links/memory-app-link-answers';
import { UserActivations } from './app-links/user-activations';
import { WindowAppLinkPrompter } from './app-links/window-app-link-prompter';
import { pagePromptContract } from '@shared/ipc/contracts/page-prompt-contract';
import { pageTypedContract } from '@shared/ipc/contracts/page-typed-contract';
import type { DefaultBrowserState } from '@shared/browser/default-browser-state';
import { getDefaultBrowserContract } from '@shared/ipc/contracts/get-default-browser-contract';
import { getSpellCheckOptionsContract } from '@shared/ipc/contracts/get-spell-check-options-contract';
import type { SpellCheckOptions } from '@shared/browser/spell-check-options';
import { SpellCheckLanguages } from './spelling/spell-check-languages';
import { LocalFileAccess } from './local-files/local-file-access';
import { LocalFileServer } from './local-files/local-file-server';
import { DiskLocalFileReader } from './local-files/disk-local-file-reader';
import { makeDefaultBrowserContract } from '@shared/ipc/contracts/make-default-browser-contract';
import { isAcceptableIncomingLink } from './is-acceptable-incoming-link';
import { localPageExtensions } from './local-page-extensions';
import { SwipeCooldown } from './swipe-cooldown';
import { SwipePreference } from './swipe-preference';
import { toLocalPageUrl } from './to-local-page-url';
import type { AppLogger } from '../logging/app-logger';
import type { PagePromptQuestion } from '@shared/browser/page-prompt-question';
import { PagePromptGuard } from './page-prompts/page-prompt-guard';
import { PagePrompts } from './page-prompts/page-prompts';
import type { PagePromptsSlot } from './page-prompts/page-prompts-slot';
import { WindowPagePrompter } from './page-prompts/window-page-prompter';
import { BrowserActions } from './actions/browser-actions';
import { ElectronPagePictureFetcher } from './actions/electron-page-picture-fetcher';
import { PageHandoff } from './actions/page-handoff';
import { LinkShowing } from './actions/link-showing';
import { PrivatePageReading } from './actions/private-page-reading';
import { PrivateWindowsPageTarget } from './actions/private-windows-page-target';
import { WindowsActionTarget } from './actions/windows-action-target';
import type { BookmarkStore } from './bookmarks/bookmark-store';
import { ElectronFileChooser } from './bookmarks/electron-file-chooser';
import { BrowserWindowMenus } from './browser-window-menus';
import { WindowMenuHandlers } from './window-menu-handlers';
import { BrowserWindows } from './browser-windows';
import { composeBrowserIdentities } from './identity/compose-browser-identities';
import { defaultUserAgentOverrides } from './identity/default-user-agent-overrides';
import { effectiveUserAgentRules } from './identity/effective-user-agent-rules';
import { UserAgentPolicy } from './identity/user-agent-policy';
import { UserAgentRuleStore } from './identity/user-agent-rule-store';
import { BrowserLayoutStore } from './layout/browser-layout-store';
import type { UserAgentRule } from '@shared/browser/user-agent-rule';
import type { SiteIcon } from '@shared/browser/site-icon';
import type { AppCommand } from './menus/app-command';
import { buildAppMenu } from './menus/build-app-menu';
import type { AppMenuItem } from './menus/app-menu-item';
import { listShortcuts, shortcutProblem, withoutShortcuts } from './menus/shortcuts';
import {
  changeShortcutContract,
  listShortcutsContract,
  pauseShortcutsContract,
  resetShortcutsContract,
} from '@shared/ipc/contracts/shortcut-contracts';
import type { ShortcutChange, ShortcutChangeResult, ShortcutEntry, ShortcutPause } from '@shared/menus/shortcut-entry';
import { collectAccelerators } from './menus/collect-accelerators';
import { ElectronAppMenu } from './menus/electron-app-menu';
import { ElectronPageTextSender } from './page-text/electron-page-text-sender';
import { PageTextReader } from './page-text/page-text-reader';
import { PasskeyNotices } from './passkeys/passkey-notices';
import { UnavailablePasskeySupport } from './passkeys/unavailable-passkey-support';
import { ElectronScreenSources } from './permissions/electron-screen-sources';
import { hasSystemScreenPicker } from './permissions/has-system-screen-picker';
import { ScreenShareGate } from './permissions/screen-share-gate';
import { TestScreenSources } from './permissions/test-screen-sources';
import { WindowPermissionPrompter } from './permissions/window-permission-prompter';
import { BrowserSessionSetup } from './session/browser-session-setup';
import { SearchSettingsStore } from './search/search-settings-store';
import { SessionRecorder } from './session/session-recorder';
import { SessionStore } from './session/session-store';
import { SignInWindows } from './sign-in/sign-in-windows';
import type { SignInWindowsSlot } from './sign-in/sign-in-windows-slot';
import type { DockedAppPages } from './window/docked-app-pages';
import { browserMigrations } from './storage/browser-migrations';
import { EngineSuggestions } from './suggestions/engine-suggestions';
import { ElectronHttpFetcher } from './suggestions/electron-http-fetcher';
import { TabIdSource } from './tab-id-source';
import { composeUserAgent } from './compose-user-agent';
import { isWrappedNotificationCheck } from './permissions/is-wrapped-notification-check';
import type { UserAgentParts } from './user-agent-parts';
import type { BrowserWindowController } from './window/browser-window-controller';

// A docked app's preload replaces the site's notifications with Orbit's own, so the real permission
// is never given: it would let the site's service worker notify past the dock's mute. The page itself
// is told it has it (see `isWrappedNotificationCheck`), as Orbit's replacement says.
const refusedForDockedApps: ReadonlySet<string> = new Set<string>(['notifications']);

/**
 * The browser part: its sessions, windows, tabs, pop-ups, history, bookmarks, permissions,
 * application menu, messages and actions.
 */
export class BrowserModule extends FeatureModule {
  public readonly name: string = 'browser';
  public readonly migrations: ReadonlyArray<Migration> = browserMigrations;
  private windows: BrowserWindows | undefined = undefined;
  private filterLists: FilterListUpdater | undefined = undefined;

  /**
   * @param sharedSignInWindows Where the browser lends its sign-in windows to the dock.
   * @param sharedMenus Where the browser lends its windows' pop-up menus to the dock.
   * @param dockedPages The apps the dock shows in the browser's windows, lent by the dock.
   * @param nowPlaying What every window's media player shows, shared with the dock.
   * @param sharedAppLinks Where the browser lends its handling of links to other apps to the dock.
   * @param sharedPrompts Where the browser lends its page prompts to the dock.
   */
  public constructor(
    private readonly sharedSignInWindows: SignInWindowsSlot,
    private readonly sharedMenus: WindowMenusSlot,
    private readonly dockedPages: DockedAppPages,
    private readonly sharedAppLinks: AppLinksSlot,
    private readonly sharedPrompts: PagePromptsSlot,
    private readonly nowPlaying: NowPlaying,
  ) {
    super();
  }

  public async start(context: FeatureContext): Promise<void> {
    const parts: UserAgentParts = {
      chromiumVersion: process.versions.chrome,
      platform: process.platform,
      brandName: 'Orbit',
      brandVersion: app.getVersion(),
    };
    // A frame from another site reads this one, not its page's: without it, the frame's scripts name
    // Electron while its requests name Orbit, and bot checks (which run in such frames) distrust that.
    app.userAgentFallback = composeUserAgent(parts);
    const userAgentRules: UserAgentRuleStore = new UserAgentRuleStore(context.database);
    const userAgents: UserAgentPolicy = new UserAgentPolicy(
      composeBrowserIdentities(parts),
      (): ReadonlyArray<UserAgentRule> => effectiveUserAgentRules(defaultUserAgentOverrides, userAgentRules.rules),
    );

    const preferences: BrowserPreferencesStore = new BrowserPreferencesStore(context.database, context.logger);
    const blocker: ContentBlocker = new ContentBlocker();
    const sessionStore: SessionStore = new SessionStore(context.database, context.logger);
    const search: SearchSettingsStore = new SearchSettingsStore(context.database, context.logger);
    const layout: BrowserLayoutStore = new BrowserLayoutStore(context.database, context.logger);
    await Promise.all([preferences.load(), search.load(), userAgentRules.load(), layout.load()]);
    const searchUrl: () => string = (): string => search.searchUrl();
    // The end-to-end tests point the importer at a fixture folder; a packaged Orbit reads Neo's own.
    const neoOverride: string | undefined = context.appInfo.isPackaged ? undefined : process.env['ORBIT_NEO_DATA_DIR'];
    const signInWindows: SignInWindows = new SignInWindows(
      context.windows,
      context.events,
      (parent: BrowserWindow, url: string): void => {
        // A docked app's sign-in window may sit over a window that has no browser tabs yet.
        (this.windows?.controllerForWindow(parent) ?? this.windows?.lastUsedOrdinary())?.tabs.openUrl(url, false);
      },
      context.logger,
    );
    const prompter: WindowPermissionPrompter = new WindowPermissionPrompter(
      (contentsId: number): BrowserWindowController | undefined => this.windowOf(contentsId, signInWindows),
    );
    // Pages' location, from the Mac's own location service (the orbit-location helper).
    const location: LocationSupply = new LocationSupply(
      locationProviderFor(context.appInfo.isPackaged),
      new ElectronLocationOverride(),
      new WindowLocationNotices((contentsId: number): BrowserWindowController | undefined =>
        this.windowOf(contentsId, signInWindows),
      ),
      (): boolean => preferences.preferences.locationExplained,
      async (): Promise<void> => {
        await preferences.update({ ...preferences.preferences, locationExplained: true });
      },
    );
    // The local files the user opened (from Finder), which tabs may show; nothing else grants one.
    const localFiles: LocalFileAccess = new LocalFileAccess();
    const sessionSetup: BrowserSessionSetup = new BrowserSessionSetup(
      userAgents,
      { page: join(__dirname, 'page-preload.js'), passkeyGuard: join(__dirname, 'passkey-guard-preload.js') },
      new UnavailablePasskeySupport(),
      new ScreenShareGate(
        // Only an unpackaged app run by the end-to-end tests may be offered a made-up screen.
        !context.appInfo.isPackaged && process.env['ORBIT_FAKE_SCREENS'] === '1'
          ? new TestScreenSources()
          : new ElectronScreenSources(),
        prompter,
        hasSystemScreenPicker(process.platform, release()),
        context.logger,
      ),
      context.logger,
      (): BrowserPreferences => preferences.preferences,
      blocker,
      (contentsId: number, referrer: string): void => {
        this.windows?.pageBlocked(contentsId, referrer);
      },
      (contentsId: number): void => {
        this.windows?.pageBusy(contentsId);
      },
      location,
      new LocalFileServer(localFiles, new DiskLocalFileReader()),
    );
    // Links to other apps follow only a key or pointer press the page preload saw.
    const activations: UserActivations = new UserActivations();
    const appLinkPrompter: WindowAppLinkPrompter = new WindowAppLinkPrompter(
      (contentsId: number): BrowserWindowController | undefined => this.windowOf(contentsId, signInWindows),
      (): BrowserWindowController | undefined => this.focusedWindow(),
    );
    const launcher: ElectronAppLauncher = new ElectronAppLauncher();
    const popupNotifier: WindowPopupNotifier = new WindowPopupNotifier(
      (contentsId: number): BrowserWindowController | undefined => this.windowOf(contentsId, signInWindows),
    );
    const pagePrompts: PagePrompts = new PagePrompts(
      new WindowPagePrompter(
        (contentsId: number): BrowserWindowController | undefined => this.windowOf(contentsId, signInWindows),
        (): BrowserWindowController | undefined => this.focusedWindow(),
      ),
      new PagePromptGuard(),
      context.logger,
    );
    this.sharedPrompts.provide(pagePrompts);
    context.ipc.answerPages(
      pagePromptContract,
      async (question: PagePromptQuestion, message: PageMessage): Promise<string | null> => {
        const page: WebContents | undefined = webContents.fromId(message.senderId);
        if (page === undefined || page.isDestroyed() || message.frameUrl === undefined) {
          return null;
        }
        return (
          (await pagePrompts.text(
            message.senderId,
            message.frameUrl,
            page.getURL(),
            question.message,
            question.value,
          )) ?? null
        );
      },
    );
    context.ipc.listenToPages(pageActivatedContract, (_payload: undefined, message: PageMessage): void => {
      activations.record(message.senderId);
    });
    context.ipc.listenToPages(pageTypedContract, (_payload: undefined, message: PageMessage): void => {
      this.windows?.pageBusy(message.senderId);
    });
    const profileStore: ProfileStore = new ProfileStore(context.database);
    const homeOverride: string = context.appInfo.isPackaged ? '' : (process.env['ORBIT_OTHER_BROWSERS_HOME'] ?? '');
    // Each profile browses with a session, history, bookmarks, passwords and answers of its own.
    const profiles: BrowserProfiles = new BrowserProfiles(
      profileStore,
      new ProfileBrowsingFactory({
        database: context.database,
        secrets: context.secrets,
        webSessions: context.webSessions,
        sessionSetup,
        preferences: (): BrowserPreferences => preferences.preferences,
        searchSettings: (): SearchSettings => search.settings,
        // Suggestions are fetched from the engine in use, in a session of their own: no cookies,
        // nothing shared with pages.
        engineSuggestions: new EngineSuggestions(
          new ElectronHttpFetcher(sessions.fromPartition('orbit-suggestions')),
          (): SearchSettings => search.settings,
          context.logger,
        ),
        permissionPrompter: prompter,
        activations,
        appLinkPrompter,
        launcher,
        popupNotifier,
        passwordPrompter: new WindowPasswordPrompter(
          (contentsId: number): BrowserWindowController | undefined => this.windowOf(contentsId, signInWindows),
          (contentsId: number): BrowserWindowController | undefined => this.windows?.controllerForPage(contentsId),
        ),
        loginPages: new ElectronLoginPages(
          // A page in no known window counts as private: nothing of it is saved.
          (contentsId: number): boolean => this.windowOf(contentsId, signInWindows)?.isPrivate ?? true,
        ),
        neoFolder: neoOverride === undefined || neoOverride === '' ? join(app.getPath('appData'), 'Neo') : neoOverride,
        // The end-to-end tests point it at a made-up home folder; a packaged Orbit looks in the user's.
        homeFolder: homeOverride === '' ? app.getPath('home') : homeOverride,
        bookmarksChanged: (profileId: string, tree: Bookmarks): void => {
          this.windows?.tellBookmarks(profileId, tree);
        },
        siteIconsChanged: (profileId: string, icons: ReadonlyArray<SiteIcon>): void => {
          this.windows?.tellSiteIcons(profileId, icons);
        },
        logger: context.logger,
      }),
      context.webSessions,
    );
    await profiles.load();
    await removeLeftoverProfileFolders(
      join(app.getPath('sessionData'), 'Partitions'),
      new Set<string>(profiles.list.map((profile: BrowserProfile): string => profile.id)),
    ).catch((error: unknown): void => {
      context.logger.warn('browser', 'Could not remove a deleted profile’s folder.', error);
    });
    // Docked apps go by the first profile's answers, and its links to other apps.
    const first: ProfileBrowsing = profiles.first;
    this.sharedAppLinks.provide(first.appLinks);
    // Sites' sign-ins: saved when the user sends one, filled when the user picks one by its field,
    // in the profile of the window the page is in. A page in no window has none.
    const passwordsOf: (contentsId: number) => PasswordManager | undefined = (
      contentsId: number,
    ): PasswordManager | undefined => {
      const window: BrowserWindowController | undefined = this.windowOf(contentsId, signInWindows);
      return window === undefined || !profiles.has(window.profileId)
        ? undefined
        : profiles.of(window.profileId).passwords;
    };
    context.ipc.listenToPages(
      pageSignInSubmittedContract,
      (submission: SignInSubmission, message: PageMessage): void => {
        passwordsOf(message.senderId)?.submitted(message, submission);
      },
    );
    context.ipc.listenToPages(pageSignInSettledContract, (_payload: undefined, message: PageMessage): void => {
      passwordsOf(message.senderId)?.settled(message);
    });
    context.ipc.listenToPages(pageSignInFocusedContract, (box: SignInFieldBox, message: PageMessage): void => {
      void passwordsOf(message.senderId)
        ?.focused(message, box)
        .catch((error: unknown): void => {
          context.logger.warn('browser', 'Could not offer saved sign-ins.', error);
        });
    });
    // Docked apps ask for permissions (and which screen to share) as the browser's pages do, in the
    // window showing them, and share the browser's remembered answers for their sites.
    context.webSessions.onRegistered((entry: WebSessionEntry): void => {
      if (entry.kind === WebSessionKind.DockApp) {
        sessionSetup.applyPermissions(entry.session, first.gate, refusedForDockedApps, isWrappedNotificationCheck);
        // Off for docked apps unless the user turns it on: web apps break more easily.
        sessionSetup.applyBlocking(
          entry.session,
          (): boolean => preferences.preferences.blockAds && preferences.preferences.blockAdsInDockedApps,
          (host: string): boolean => first.blockingExceptions.has(host),
        );
      }
    });
    // Spell-check languages, in every page Orbit shows: its own (a message being written), the
    // browser's, private windows' and docked apps'.
    const spelling: SpellCheckLanguages = new SpellCheckLanguages(
      (): ReadonlyArray<string> => preferences.preferences.spellCheckLanguages,
      (): ReadonlyArray<string> => [...app.getPreferredSystemLanguages(), app.getLocale()],
      process.platform === 'darwin',
      context.logger,
    );
    spelling.add(sessions.defaultSession);
    context.webSessions.onRegistered((entry: WebSessionEntry): void => {
      spelling.add(entry.session);
    });
    preferences.onChanged((): void => {
      spelling.apply();
    });
    context.ipc.handle(getSpellCheckOptionsContract, async (): Promise<SpellCheckOptions> =>
      Promise.resolve(spelling.options(first.session)),
    );
    this.sharedSignInWindows.provide(signInWindows);

    const popupHosts: PopupHosts = new PopupHosts();
    // A tab's article, read by its preload: for reader view, and for saving the page to notes.
    const articles: PageArticleReader = new PageArticleReader(new ElectronPageArticleSender());
    const windows: BrowserWindows = new BrowserWindows({
      windows: context.windows,
      dockedPages: this.dockedPages,
      nowPlaying: this.nowPlaying,
      profiles,
      sessionSetup,
      webSessions: context.webSessions,
      prompter,
      popupHosts,
      events: context.events,
      ids: new TabIdSource(),
      userAgents,
      signInWindows,
      privateAppLinks: (): AppLinkGate =>
        new AppLinkGate(activations, new MemoryAppLinkAnswers(), appLinkPrompter, launcher, context.logger),
      prompts: pagePrompts,
      files: new ElectronFileChooser(),
      developerTools: (): boolean => preferences.preferences.developerTools,
      localFiles,
      privatePopups: (): PopupBlocker =>
        new PopupBlocker(activations, new MemoryPopupSites(), popupNotifier, context.logger),
      sleepTabsAfterMinutes: (): number => preferences.preferences.sleepTabsAfterMinutes,
      searchShortcuts: (): ReadonlyArray<SearchShortcut> => preferences.preferences.searchShortcuts,
      recorder: new SessionRecorder(sessionStore, context.logger),
      handoff: new PageHandoff(context.actions, articles, new ElectronPagePictureFetcher()),
      homePage: (): string => context.settings.settings.homePage,
      newTabUrl: (): string | undefined =>
        context.settings.settings.newTabShows === NewTabShows.HomePage ? context.settings.settings.homePage : undefined,
      searchUrl,
      isPackaged: context.appInfo.isPackaged,
      platform: process.platform,
      logger: context.logger,
    });
    this.windows = windows;
    const profileOf: (senderId: number) => ProfileBrowsing = (senderId: number): ProfileBrowsing =>
      windows.browsingOf(senderId);
    new ProfileHandlers(profiles, windows).register(context.ipc);
    new PasswordHandlers(
      (senderId: number): LoginStore => profileOf(senderId).logins,
      // Only an unpackaged app run by the end-to-end tests may skip Touch ID.
      !context.appInfo.isPackaged && process.env['ORBIT_FAKE_USER_CHECK'] === '1'
        ? new TestUserCheck()
        : new TouchIdUserCheck(),
      new ElectronFileChooser(),
      context.logger,
    ).register(context.ipc);
    const windowMenus: BrowserWindowMenus = new BrowserWindowMenus(windows);
    this.sharedMenus.provide(windowMenus);
    new WindowMenuHandlers(windowMenus).register(context.ipc);
    windows.start(await sessionStore.load());
    // Links clicked in other apps, with Orbit as the default browser.
    context.incomingLinks.handle(['http:', 'https:'], (url: string): void => {
      if (!isAcceptableIncomingLink(url)) {
        context.logger.warn('browser', `Refused a link from outside Orbit: ${url.slice(0, 200)}`);
        return;
      }
      void windows.openIncomingLink(url).catch((error: unknown): void => {
        context.logger.warn('browser', 'Could not open a link from outside Orbit.', error);
      });
    });
    // Web pages on the Mac's disk the user opened with Orbit, from Finder or the Dock. Opening one
    // grants it, and the files beside it, to tabs (see `LocalFileAccess`).
    context.incomingFiles.handle(localPageExtensions, (path: string): void => {
      void this.openLocalPage(windows, path, context.logger);
    });
    const defaultBrowserState: () => DefaultBrowserState = (): DefaultBrowserState => ({
      isDefault: context.defaultApps.isDefaultFor('https') && context.defaultApps.isDefaultFor('http'),
      canChange: context.appInfo.isPackaged,
    });
    context.ipc.handle(getDefaultBrowserContract, async (): Promise<DefaultBrowserState> =>
      Promise.resolve(defaultBrowserState()),
    );
    context.ipc.handle(makeDefaultBrowserContract, async (): Promise<DefaultBrowserState> => {
      // Only the installed app declares the schemes; an unpackaged run would register Electron itself.
      if (context.appInfo.isPackaged) {
        context.defaultApps.makeDefaultFor('http');
        context.defaultApps.makeDefaultFor('https');
      }
      return Promise.resolve(defaultBrowserState());
    });
    // The lists load on a thread of their own; until they have, nothing is blocked.
    this.filterLists = new FilterListUpdater(
      filterListSources,
      new NodeFilterListFiles(join(__dirname, 'filter-lists'), join(context.userDataPath, 'Filter Lists')),
      new ElectronFilterListFetcher(sessions.fromPartition('orbit-filter-lists')),
      new WorkerFilterEngineBuilder(join(__dirname, 'filter-engine-worker.js')),
      blocker,
      context.logger,
    );
    void this.filterLists.start().catch((error: unknown): void => {
      context.logger.warn('browser', 'Could not load the filter lists.', error);
    });

    new PopupHandlers(popupHosts).register(context.ipc);
    context.ipc.handle(
      getSiteIconsContract,
      async (_request: undefined, sender: IpcInvocation): Promise<ReadonlyArray<SiteIcon>> =>
        Promise.resolve(profileOf(sender.senderId).siteIcons.icons),
    );
    new BrowserHandlers(windows, search, userAgentRules, layout, preferences).register(context.ipc);
    context.ipc.handle(
      listOtherBrowsersContract,
      async (_request: undefined, sender: IpcInvocation): Promise<ReadonlyArray<OtherBrowserProfile>> =>
        profileOf(sender.senderId).otherBrowsers.profiles(),
    );
    context.ipc.handle(
      importOtherBrowserContract,
      async (request: OtherBrowserImportRequest, sender: IpcInvocation): Promise<OtherBrowserImportResult> =>
        profileOf(sender.senderId).otherBrowsers.import(request),
    );
    new SiteDataHandlers(profileOf).register(context.ipc);
    signInWindows.register(context.ipc);

    context.ipc.listenToPages(pageHistoryButtonContract, (button: PageHistoryButton, message: PageMessage): void => {
      windows.pageHistoryButton(message.senderId, button.isBack);
    });
    // A two-finger swipe does the same, unless the Mac's own trackpad setting turns that off.
    const swipePreference: SwipePreference = new SwipePreference();
    const swipeCooldown: SwipeCooldown = new SwipeCooldown();
    context.ipc.listenToPages(pageHistorySwipeContract, (swipe: PageHistoryButton, message: PageMessage): void => {
      if (message.isTopFrame && swipePreference.isOn() && swipeCooldown.accept(message.senderId)) {
        windows.pageHistoryButton(message.senderId, swipe.isBack);
      }
    });
    // The media player in every window's title strip: tabs report their sound here, as docked apps do.
    const nowPlaying: NowPlayingHandlers = new NowPlayingHandlers(this.nowPlaying, context.events);
    nowPlaying.register(context.ipc);
    context.windows.onOpened((window: BrowserWindow): void => {
      const windowId: number = window.webContents.id;
      window.on('closed', (): void => {
        nowPlaying.windowClosed(windowId);
      });
    });
    // A site asking for one of the user's certificates: asked about, never sent without asking.
    const clientCertificates: ClientCertificateChooser = new ClientCertificateChooser(
      async (host: string, certificates: ReadonlyArray<ClientCertificate>): Promise<ClientCertificate | undefined> => {
        const window: BrowserWindowController | undefined = this.focusedWindow() ?? windows.lastUsedOrdinary();
        const index: number | undefined = await window?.askClientCertificate(
          host,
          certificates.map((certificate: ClientCertificate): string =>
            `${certificate.subjectName} (from ${certificate.issuerName})`.slice(0, 200),
          ),
        );
        return index === undefined ? undefined : certificates[index];
      },
    );
    app.on(
      'select-client-certificate',
      (
        event: Electron.Event,
        _contents: WebContents | null,
        url: string,
        list: Array<Electron.Certificate>,
        callback: (certificate?: Electron.Certificate) => void,
      ): void => {
        event.preventDefault();
        void clientCertificates
          .choose(url, list)
          .then((chosen: ClientCertificate | undefined): void => {
            callback(list.find((certificate: Electron.Certificate): boolean => certificate === chosen));
          })
          .catch((): void => {
            callback();
          });
      },
    );
    // The new tab page's most visited sites, one page each: none in a private window. Many pages are
    // read, as one site can fill the top of the list. Their icons are fetched for any site whose icon
    // isn't kept yet, as bookmarks' are, so each tile can show one.
    context.ipc.handle(
      listTopSitesContract,
      async (_request: undefined, sender: IpcInvocation): Promise<ReadonlyArray<TopSite>> => {
        if (windows.forSender(sender.senderId).isPrivate) {
          return [];
        }
        const { history, siteIcons } = profileOf(sender.senderId);
        const pages: ReadonlyArray<VisitedPage> = onePagePerSite(await history.mostVisited('', 200), 8);
        siteIcons.fillFor(pages.map((page: VisitedPage): string => page.url));
        return pages.map((page: VisitedPage): TopSite => ({ url: page.url, title: page.title }));
      },
    );
    // Tabs dragged between windows: only a drag Orbit's own strip started moves a tab.
    const tabDrags: TabDrags = new TabDrags();
    context.ipc.handle(startTabDragContract, async (request: TabRequest, sender: IpcInvocation): Promise<undefined> => {
      if (windows.forSender(sender.senderId).tabs.tab(request.tabId) !== undefined) {
        tabDrags.started(request.tabId);
      }
      return Promise.resolve(undefined);
    });
    context.ipc.handle(dropTabContract, async (request: TabDrop, sender: IpcInvocation): Promise<undefined> => {
      if (tabDrags.finish(request.tabId)) {
        windows.forSender(sender.senderId).takeTab(request.tabId, request.index);
      }
      return Promise.resolve(undefined);
    });
    context.ipc.handle(dragTabOutContract, async (request: TabDragOut, sender: IpcInvocation): Promise<undefined> => {
      if (tabDrags.finish(request.tabId)) {
        windows.forSender(sender.senderId).moveToNewWindow(request.tabId, { x: request.x, y: request.y });
      }
      return Promise.resolve(undefined);
    });
    // A file dropped on a window's strip opens there, private window or not, as the user chose it.
    context.ipc.handle(
      openDroppedFileContract,
      async (request: DroppedFile, sender: IpcInvocation): Promise<undefined> => {
        const target: BrowserWindowController = windows.forSender(sender.senderId);
        const url: string | undefined = await toLocalPageUrl(request.path);
        if (url === undefined || !windows.openLocalFileIn(target, url)) {
          await target.sayFileNotOpened();
        }
        return undefined;
      },
    );
    // Reader view: a tab's article, read by its preload, and whether its page looks like one.
    context.ipc.listenToPages(pageArticleContract, (answer: PageArticleAnswer, message: PageMessage): void => {
      articles.receive(answer, message);
    });
    context.ipc.listenToPages(pageReaderableContract, (answer: PageReaderable, message: PageMessage): void => {
      if (message.isTopFrame) {
        windows.pageReaderable(message.senderId, answer.isReaderable);
      }
    });
    context.ipc.handle(
      readArticleContract,
      async (request: TabRequest, sender: IpcInvocation): Promise<PageArticle | null> => {
        const contentsId: number | undefined = windows.forSender(sender.senderId).tabs.view(request.tabId)?.contentsId;
        return contentsId === undefined ? null : ((await articles.read(contentsId)) ?? null);
      },
    );
    const reader: PageTextReader = new PageTextReader(new ElectronPageTextSender());
    context.ipc.listenToPages(pageTextContract, (text: PageText, message: PageMessage): void => {
      reader.receive(text, message);
    });
    const passkeyNotices: PasskeyNotices = new PasskeyNotices();
    context.ipc.listenToPages(pagePasskeyDeclinedContract, (_payload: undefined, message: PageMessage): void => {
      const site: string | undefined = passkeyNotices.shouldExplain(message.frameUrl);
      if (site !== undefined) {
        void this.windowOf(message.senderId, signInWindows)?.explainPasskey(site);
      }
    });
    new BrowserActions(
      new WindowsActionTarget(windows),
      reader,
      (): BookmarkStore => profiles.of(windows.lastUsedOrdinary()?.profileId ?? defaultProfileId).bookmarks,
      searchUrl,
    ).register(context.actions);
    new PrivatePageReading(new PrivateWindowsPageTarget(windows), reader).register(context.actions);
    // A docked app's links open as tabs and bring the browser forward, for the user's own click;
    // a page already open in a tab asks first whether to switch to it.
    new LinkShowing({
      show: async (url: string): Promise<void> => windows.showLink(url),
    }).register(context.actions);

    // The browser owns the application menu; other parts add to it through `context.menu`, and it
    // is rebuilt each time they do.
    const sender: ElectronMenuCommandSender = new ElectronMenuCommandSender(
      context.windows,
      context.events,
      context.logger,
    );
    const appMenu: ElectronAppMenu = new ElectronAppMenu(
      (command: AppCommand, position: number): void => {
        void windows.runAppCommand(command, position);
      },
      (command: MenuCommand): void => {
        void sender.send(command);
      },
    );
    // The menu (and so the keyboard shortcuts) with the user's own shortcuts in place.
    const menuWith: (shortcuts: Readonly<Record<string, string>>) => ReadonlyArray<AppMenuItem> = (
      shortcuts: Readonly<Record<string, string>>,
    ): ReadonlyArray<AppMenuItem> =>
      buildAppMenu(context.appInfo.name, process.platform, context.appInfo.isPackaged, context.menu, shortcuts);
    let isPaused: boolean = false;
    const installMenu: () => void = (): void => {
      const menu: ReadonlyArray<AppMenuItem> = menuWith(preferences.preferences.shortcuts);
      appMenu.install(isPaused ? withoutShortcuts(menu) : menu);
    };
    context.ipc.handle(pauseShortcutsContract, async (pause: ShortcutPause): Promise<undefined> => {
      isPaused = pause.isPaused;
      installMenu();
      return Promise.resolve(undefined);
    });
    const shortcutList: () => ReadonlyArray<ShortcutEntry> = (): ReadonlyArray<ShortcutEntry> =>
      listShortcuts(menuWith({}), preferences.preferences.shortcuts);
    context.ipc.handle(listShortcutsContract, async (): Promise<ReadonlyArray<ShortcutEntry>> =>
      Promise.resolve(shortcutList()),
    );
    context.ipc.handle(changeShortcutContract, async (change: ShortcutChange): Promise<ShortcutChangeResult> => {
      const known: boolean = shortcutList().some((entry: ShortcutEntry): boolean => entry.id === change.id);
      if (!known) {
        return { shortcuts: shortcutList(), problem: 'That command isn’t in the menu.' };
      }
      // The default back: the user's own shortcut for it goes.
      const kept: Record<string, string> = Object.fromEntries(
        Object.entries(preferences.preferences.shortcuts).filter(([id]: [string, string]): boolean => id !== change.id),
      );
      if (change.accelerator !== null) {
        if (change.accelerator !== '') {
          const problem: string | undefined = shortcutProblem(
            change.id,
            change.accelerator,
            menuWith(preferences.preferences.shortcuts),
            process.platform,
          );
          if (problem !== undefined) {
            return { shortcuts: shortcutList(), problem };
          }
        }
        kept[change.id] = change.accelerator;
      }
      await preferences.update({ ...preferences.preferences, shortcuts: kept });
      installMenu();
      return { shortcuts: shortcutList() };
    });
    context.ipc.handle(resetShortcutsContract, async (): Promise<ReadonlyArray<ShortcutEntry>> => {
      await preferences.update({ ...preferences.preferences, shortcuts: {} });
      installMenu();
      return shortcutList();
    });
    context.menu.reserve(
      collectAccelerators(buildAppMenu(context.appInfo.name, process.platform, context.appInfo.isPackaged)),
    );
    context.menu.onChanged(installMenu);
    installMenu();
  }

  public override async stop(): Promise<void> {
    this.filterLists?.stop();
    await this.windows?.quit();
  }

  // A page file the user opened opens as a link from another app does, once it proves to be one,
  // and is granted to tabs with the files beside it.
  private async openLocalPage(windows: BrowserWindows, path: string, logger: AppLogger): Promise<void> {
    try {
      const url: string | undefined = await toLocalPageUrl(path);
      if (url === undefined) {
        logger.warn('browser', `Refused a file from outside Orbit: ${path.slice(0, 200)}`);
        return;
      }
      await windows.openLocalFile(url);
    } catch (error: unknown) {
      logger.warn('browser', 'Could not open a file from outside Orbit.', error);
    }
  }

  // The browser window a page is in: one of its tabs, a sign-in window it opened, or (for a docked
  // app's page) the window drawing it.
  private windowOf(contentsId: number, signInWindows: SignInWindows): BrowserWindowController | undefined {
    const tabWindow: BrowserWindowController | undefined = this.windows?.controllerForPage(contentsId);
    if (tabWindow !== undefined) {
      return tabWindow;
    }
    const parent: BrowserWindow | undefined = signInWindows.parentOf(contentsId) ?? this.ownerOf(contentsId);
    return parent === undefined ? undefined : this.windows?.controllerForWindow(parent);
  }

  // The browser window the user is working in: the focused window, or the one under a focused
  // pop-up or sign-in window.
  private focusedWindow(): BrowserWindowController | undefined {
    const focused: BrowserWindow | null = BrowserWindow.getFocusedWindow();
    const window: BrowserWindow | null = focused?.getParentWindow() ?? focused;
    return window === null ? undefined : this.windows?.controllerForWindow(window);
  }

  private ownerOf(contentsId: number): BrowserWindow | undefined {
    const contents: WebContents | undefined = webContents.fromId(contentsId);
    if (contents === undefined || contents.isDestroyed()) {
      return undefined;
    }
    return BrowserWindow.fromWebContents(contents) ?? undefined;
  }
}

// The Mac's own location service, by the helper packaged with Orbit (or built beside it for a run
// from the source); a made-up place for the end-to-end tests; elsewhere, a refusal.
function locationProviderFor(isPackaged: boolean): LocationProvider {
  const fake: string = isPackaged ? '' : (process.env['ORBIT_FAKE_LOCATION'] ?? '');
  const [latitude, longitude] = fake.split(',').map(Number);
  if (fake !== '' && latitude !== undefined && longitude !== undefined && Number.isFinite(latitude + longitude)) {
    return new FixedLocationProvider({ latitude, longitude, accuracy: 25 });
  }
  if (process.platform !== 'darwin') {
    return new UnavailableLocationProvider('Orbit can find your location on a Mac only, for now.');
  }
  return new HelperLocationProvider(
    isPackaged
      ? join(process.resourcesPath, 'native', 'orbit-location')
      : join(app.getAppPath(), 'build', 'native', 'orbit-location'),
  );
}
