import { defaultProfileId } from '@shared/browser/profiles/default-profile-id';
import type { Bookmarks } from '@shared/browser/bookmarks';
import type { BrowserPreferences } from '@shared/browser/browser-preferences';
import type { SearchSettings } from '@shared/browser/search-settings';
import type { SearchShortcut } from '@shared/browser/search-shortcut';
import type { SiteIcon } from '@shared/browser/site-icon';
import { type Session, session as sessions } from 'electron';

import type { AppLogger } from '../../logging/app-logger';
import type { SecretStore } from '../../secrets/secret-store';
import type { Database } from '../../storage/database';
import { WebSessionKind } from '../../web/web-session-kind';
import type { WebSessions } from '../../web/web-sessions';
import { AppLinkAnswerStore } from '../app-links/app-link-answer-store';
import { AppLinkGate } from '../app-links/app-link-gate';
import type { AppLauncher } from '../app-links/app-launcher';
import type { AppLinkPrompter } from '../app-links/app-link-prompter';
import type { UserActivations } from '../app-links/user-activations';
import { BlockingExceptionStore } from '../blocking/blocking-exception-store';
import { StoredBlockingControls } from '../blocking/stored-blocking-controls';
import { BookmarkFiles } from '../bookmarks/bookmark-files';
import { BookmarkStore } from '../bookmarks/bookmark-store';
import { bookmarkUrls } from '../bookmarks/bookmark-urls';
import { ElectronFileChooser } from '../bookmarks/electron-file-chooser';
import { OtherBrowserImporter } from '../browser-import/other-browser-importer';
import { CertificateGate } from '../certificates/certificate-gate';
import { HstsHostStore } from '../certificates/hsts-host-store';
import { CookieExceptionStore } from '../cookies/cookie-exception-store';
import { CookiePolicy } from '../cookies/cookie-policy';
import { SessionSiteControls } from '../cookies/session-site-controls';
import type { SiteControls } from '../cookies/site-controls';
import { BrowsingDataCleaner } from '../data/browsing-data-cleaner';
import { HistoryStore } from '../history/history-store';
import { StoredHistoryRecorder } from '../history/stored-history-recorder';
import { HttpsUpgrades } from '../https-first/https-upgrades';
import { ElectronSiteIconFetcher } from '../icons/electron-site-icon-fetcher';
import { SiteIconStore } from '../icons/site-icon-store';
import { SiteIcons } from '../icons/site-icons';
import { NeoImporter } from '../neo-import/neo-importer';
import { NodeNeoFiles } from '../neo-import/node-neo-files';
import type { LoginPages } from '../passwords/login-pages';
import { LoginStore } from '../passwords/login-store';
import { PasswordManager } from '../passwords/password-manager';
import type { PasswordPrompter } from '../passwords/password-prompter';
import { PermissionGate } from '../permissions/permission-gate';
import type { PermissionPrompter } from '../permissions/permission-prompter';
import { SitePermissionStore } from '../permissions/site-permission-store';
import { PopupBlocker } from '../popup-blocking/popup-blocker';
import type { PopupNotifier } from '../popup-blocking/popup-notifier';
import { PopupSiteStore } from '../popup-blocking/popup-site-store';
import type { BrowserSessionSetup } from '../session/browser-session-setup';
import type { SearchSuggestionSource } from '../suggestions/search-suggestion-source';
import { SuggestionService } from '../suggestions/suggestion-service';
import { StoredZoomLevels } from '../zoom/stored-zoom-levels';
import type { ProfileBrowsing } from './profile-browsing';

/**
 * What every profile's browsing is made with: the parts that ask, listen or fetch on behalf of
 * whichever page needs them, and the choices every profile shares.
 */
export interface ProfileBrowsingFactoryDependencies {
  readonly database: Database;
  readonly secrets: SecretStore;
  readonly webSessions: WebSessions;
  readonly sessionSetup: BrowserSessionSetup;
  readonly preferences: () => BrowserPreferences;
  readonly searchSettings: () => SearchSettings;
  readonly engineSuggestions: SearchSuggestionSource;
  readonly permissionPrompter: PermissionPrompter;
  readonly activations: UserActivations;
  readonly appLinkPrompter: AppLinkPrompter;
  readonly launcher: AppLauncher;
  readonly popupNotifier: PopupNotifier;
  readonly passwordPrompter: PasswordPrompter;
  readonly loginPages: LoginPages;
  /** Neo's data folder. */
  readonly neoFolder: string;
  /** The home folder other browsers are looked for in. */
  readonly homeFolder: string;
  /** Tells a profile's windows its bookmarks changed. */
  readonly bookmarksChanged: (profileId: string, bookmarks: Bookmarks) => void;
  /** Tells a profile's windows its site icons changed. */
  readonly siteIconsChanged: (profileId: string, icons: ReadonlyArray<SiteIcon>) => void;
  readonly logger: AppLogger;
}

/**
 * Makes what a profile browses with: its own session, and its own rows of the browser's tables.
 */
export class ProfileBrowsingFactory {
  public constructor(private readonly shared: ProfileBrowsingFactoryDependencies) {}

  /**
   * @param id The profile.
   * @returns Returns its browsing, loaded, with its session set up and announced.
   */
  public async create(id: string): Promise<ProfileBrowsing> {
    const { database, logger, preferences, activations } = this.shared;
    const history: HistoryStore = new HistoryStore(database, id);
    const bookmarks: BookmarkStore = new BookmarkStore(database, id);
    const permissions: SitePermissionStore = new SitePermissionStore(database, id);
    const appLinkAnswers: AppLinkAnswerStore = new AppLinkAnswerStore(database, id);
    const hsts: HstsHostStore = new HstsHostStore(database, id);
    const blockingExceptions: BlockingExceptionStore = new BlockingExceptionStore(database, id);
    const popupSites: PopupSiteStore = new PopupSiteStore(database, id);
    const cookieExceptions: CookieExceptionStore = new CookieExceptionStore(database, id);
    const zoom: StoredZoomLevels = new StoredZoomLevels(database, id, logger);
    const siteIcons: SiteIcons = new SiteIcons(
      new SiteIconStore(database, id),
      // A session of its own, kept in memory: icons are fetched without the user's cookies.
      new ElectronSiteIconFetcher(sessions.fromPartition('orbit-site-icons')),
      logger,
    );
    await Promise.all([
      bookmarks.load(),
      permissions.load(),
      appLinkAnswers.load(),
      hsts.load(),
      blockingExceptions.load(),
      popupSites.load(),
      cookieExceptions.load(),
      zoom.load(),
      siteIcons.load(),
    ]);
    bookmarks.onChanged((tree: Bookmarks): void => {
      this.shared.bookmarksChanged(id, tree);
      siteIcons.fillFor(bookmarkUrls(tree));
    });
    siteIcons.onChanged((icons: ReadonlyArray<SiteIcon>): void => {
      this.shared.siteIconsChanged(id, icons);
    });

    // The first profile keeps the session the browser had before there were others.
    const isDefault: boolean = id === defaultProfileId;
    const session: Session = sessions.fromPartition(isDefault ? 'persist:browser' : `persist:browser-${id}`);
    const gate: PermissionGate = new PermissionGate(permissions, this.shared.permissionPrompter);
    const httpsUpgrades: HttpsUpgrades = new HttpsUpgrades();
    const cookies: CookiePolicy = new CookiePolicy(
      (): boolean => preferences().blockThirdPartyCookies,
      (host: string): boolean => cookieExceptions.has(host),
    );
    const logins: LoginStore = new LoginStore(database, id, this.shared.secrets);
    this.shared.sessionSetup.apply(session, {
      gate,
      upgrades: httpsUpgrades,
      hsts,
      cookies,
      isAllowedSite: (host: string): boolean => blockingExceptions.has(host),
    });
    this.shared.webSessions.register({
      session,
      kind: WebSessionKind.Browser,
      label: isDefault ? 'Browser' : `Browser ${id}`,
    });
    siteIcons.fillFor(bookmarkUrls(bookmarks.bookmarks));
    return {
      id,
      session,
      history,
      recorder: new StoredHistoryRecorder(history, logger),
      bookmarks,
      bookmarkFiles: new BookmarkFiles(bookmarks, new ElectronFileChooser()),
      permissions,
      gate,
      appLinks: new AppLinkGate(activations, appLinkAnswers, this.shared.appLinkPrompter, this.shared.launcher, logger),
      hsts,
      certificates: new CertificateGate(hsts),
      httpsUpgrades,
      popupBlocker: new PopupBlocker(activations, popupSites, this.shared.popupNotifier, logger),
      cookieExceptions,
      cookies,
      blockingExceptions,
      blocking: new StoredBlockingControls(preferences, blockingExceptions),
      siteControls: (windowSession: Session, isPrivate: boolean): SiteControls =>
        new SessionSiteControls(windowSession, preferences, cookieExceptions, !isPrivate),
      zoom,
      siteIcons,
      logins,
      passwords: new PasswordManager(logins, this.shared.passwordPrompter, this.shared.loginPages, activations, logger),
      suggestions: new SuggestionService(
        history,
        bookmarks,
        this.shared.engineSuggestions,
        this.shared.searchSettings,
        (): ReadonlyArray<SearchShortcut> => preferences().searchShortcuts,
      ),
      cleaner: new BrowsingDataCleaner(
        session,
        history,
        permissions,
        appLinkAnswers,
        popupSites,
        hsts,
        zoom,
        siteIcons,
        logger,
      ),
      neo: new NeoImporter(
        new NodeNeoFiles(),
        new ElectronFileChooser(),
        bookmarks,
        history,
        this.shared.neoFolder,
        logger,
      ),
      otherBrowsers: new OtherBrowserImporter(bookmarks, history, this.shared.homeFolder, logger),
    };
  }
}
