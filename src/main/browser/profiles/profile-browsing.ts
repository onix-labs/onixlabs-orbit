import type { Session } from 'electron';

import type { AppLinkHandler } from '../app-links/app-link-handler';
import type { BlockingControls } from '../blocking/blocking-controls';
import type { BlockingExceptionStore } from '../blocking/blocking-exception-store';
import type { BookmarkFiles } from '../bookmarks/bookmark-files';
import type { BookmarkStore } from '../bookmarks/bookmark-store';
import type { OtherBrowserImporter } from '../browser-import/other-browser-importer';
import type { CertificateGate } from '../certificates/certificate-gate';
import type { HstsHostStore } from '../certificates/hsts-host-store';
import type { CookieExceptionStore } from '../cookies/cookie-exception-store';
import type { CookiePolicy } from '../cookies/cookie-policy';
import type { SiteControls } from '../cookies/site-controls';
import type { BrowsingDataCleaner } from '../data/browsing-data-cleaner';
import type { HistoryStore } from '../history/history-store';
import type { StoredHistoryRecorder } from '../history/stored-history-recorder';
import type { HttpsUpgrades } from '../https-first/https-upgrades';
import type { SiteIcons } from '../icons/site-icons';
import type { NeoImporter } from '../neo-import/neo-importer';
import type { LoginStore } from '../passwords/login-store';
import type { PasswordManager } from '../passwords/password-manager';
import type { PermissionGate } from '../permissions/permission-gate';
import type { SitePermissionStore } from '../permissions/site-permission-store';
import type { PopupBlocker } from '../popup-blocking/popup-blocker';
import type { SuggestionService } from '../suggestions/suggestion-service';
import type { ZoomLevels } from '../zoom-levels';

/**
 * Everything one profile browses with and keeps. Nothing here is shared with another profile, so
 * a window given one of these can only see that profile's.
 */
export interface ProfileBrowsing {
  readonly id: string;
  /** Its cookies, site data and cache. */
  readonly session: Session;
  readonly history: HistoryStore;
  /** Where its ordinary windows' visits go. */
  readonly recorder: StoredHistoryRecorder;
  readonly bookmarks: BookmarkStore;
  readonly bookmarkFiles: BookmarkFiles;
  readonly permissions: SitePermissionStore;
  /** What answers its pages' permission requests. */
  readonly gate: PermissionGate;
  /** What decides about its ordinary windows' links to other apps. */
  readonly appLinks: AppLinkHandler;
  /** The sites that asked for secure connections only, which its private windows consult too. */
  readonly hsts: HstsHostStore;
  /** The certificates the user chose to trust in its ordinary windows, until Orbit quits. */
  readonly certificates: CertificateGate;
  /** "Always use secure connections": the sites opened over plain `http:` anyway. */
  readonly httpsUpgrades: HttpsUpgrades;
  /** Blocks its ordinary windows' pop-ups without a click. */
  readonly popupBlocker: PopupBlocker;
  readonly cookieExceptions: CookieExceptionStore;
  readonly cookies: CookiePolicy;
  readonly blockingExceptions: BlockingExceptionStore;
  /** Ad and tracker blocking, as each window's shield menu changes it. */
  readonly blocking: BlockingControls;
  /** What a window's padlock menu shows and changes about a site, in the window's session. */
  readonly siteControls: (session: Session, isPrivate: boolean) => SiteControls;
  readonly zoom: ZoomLevels;
  readonly siteIcons: SiteIcons;
  readonly logins: LoginStore;
  readonly passwords: PasswordManager;
  readonly suggestions: SuggestionService;
  readonly cleaner: BrowsingDataCleaner;
  readonly neo: NeoImporter;
  readonly otherBrowsers: OtherBrowserImporter;
}
