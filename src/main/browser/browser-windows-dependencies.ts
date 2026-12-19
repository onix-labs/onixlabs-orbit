import type { SearchShortcut } from '@shared/browser/search-shortcut';
import type { Session } from 'electron';

import type { EventPublisher } from '../ipc/event-publisher';
import type { AppLogger } from '../logging/app-logger';
import type { PopupHosts } from '../popups/popup-hosts';
import type { WebSessions } from '../web/web-sessions';
import type { AppWindows } from '../windows/app-windows';
import type { PageHandoff } from './actions/page-handoff';
import type { AppLinkHandler } from './app-links/app-link-handler';
import type { PagePromptHandler } from './page-prompts/page-prompt-handler';
import type { CertificateGate } from './certificates/certificate-gate';
import type { HstsHosts } from './certificates/hsts-hosts';
import type { FileChooser } from './bookmarks/file-chooser';
import type { SiteControls } from './cookies/site-controls';
import type { HttpsUpgrades } from './https-first/https-upgrades';
import type { BlockingControls } from './blocking/blocking-controls';
import type { PopupBlocker } from './popup-blocking/popup-blocker';
import type { BookmarkFiles } from './bookmarks/bookmark-files';
import type { BookmarkStore } from './bookmarks/bookmark-store';
import type { BrowsingDataCleaner } from './data/browsing-data-cleaner';
import type { HistoryStore } from './history/history-store';
import type { UserAgentPolicy } from './identity/user-agent-policy';
import type { PermissionPrompter } from './permissions/permission-prompter';
import type { BrowserSessionSetup } from './session/browser-session-setup';
import type { SessionRecorder } from './session/session-recorder';
import type { SignInWindowOpener } from './sign-in-window-opener';
import type { SuggestionService } from './suggestions/suggestion-service';
import type { TabIdSource } from './tab-id-source';
import type { ZoomLevels } from './zoom-levels';
import type { NowPlaying } from '../media/now-playing';
import type { LocalFileAccess } from './local-files/local-file-access';
import type { DockedAppPages } from './window/docked-app-pages';
import type { SiteIconRecorder } from './icons/site-icon-recorder';

/**
 * What the browser's windows work with.
 */
export interface BrowserWindowsDependencies {
  readonly windows: AppWindows;
  /** The docked apps windows show in place of their tabs. */
  readonly dockedPages: DockedAppPages;
  /** What every window's media player shows: each tab's page reports its sound here. */
  readonly nowPlaying: NowPlaying;
  readonly session: Session;
  readonly sessionSetup: BrowserSessionSetup;
  readonly webSessions: WebSessions;
  readonly prompter: PermissionPrompter;
  readonly popupHosts: PopupHosts;
  readonly events: EventPublisher;
  readonly ids: TabIdSource;
  readonly userAgents: UserAgentPolicy;
  readonly signInWindows: SignInWindowOpener;
  /** What decides about ordinary windows' links to other apps. */
  readonly appLinks: AppLinkHandler;
  /** Makes the same for a private window, remembering its answers in memory only. */
  readonly privateAppLinks: () => AppLinkHandler;
  /** Asks the user what pages need them for: HTTP sign-in, leaving a page, a page that is stuck. */
  readonly prompts: PagePromptHandler;
  /** The certificates the user chose to trust in ordinary windows, until Orbit quits. */
  readonly certificates: CertificateGate;
  /** The sites that asked for secure connections only, which private windows consult too. */
  readonly hsts: HstsHosts;
  /** Asks where to save a page. */
  readonly files: FileChooser;
  /** Whether the user turned the developer tools on in Settings. */
  readonly developerTools: () => boolean;
  /** "Always use secure connections" in ordinary windows: the sites opened over plain `http:` anyway. */
  readonly httpsUpgrades: HttpsUpgrades;
  /** What a window's padlock menu shows and changes about a site, in the window's session. */
  readonly siteControls: (session: Session, isPrivate: boolean) => SiteControls;
  /** Ad and tracker blocking, as each window's shield menu changes it. */
  readonly blocking: BlockingControls;
  /** The local files the user opened, which ordinary windows' tabs may show. */
  readonly localFiles: LocalFileAccess;
  /** Blocks ordinary windows' pop-ups without a click. */
  readonly popupBlocker: PopupBlocker;
  /** Makes the same for a private window, remembering its allowed sites in memory only. */
  readonly privatePopups: () => PopupBlocker;
  /** How long a tab goes unseen before it sleeps, in minutes, or 0 for never. */
  readonly sleepTabsAfterMinutes: () => number;
  /** The search shortcuts typed in the address bar (`w cats`). */
  readonly searchShortcuts: () => ReadonlyArray<SearchShortcut>;
  readonly history: HistoryStore;
  readonly bookmarks: BookmarkStore;
  readonly bookmarkFiles: BookmarkFiles;
  readonly suggestions: SuggestionService;
  readonly zoom: ZoomLevels;
  readonly siteIcons: SiteIconRecorder;
  readonly recorder: SessionRecorder;
  readonly cleaner: BrowsingDataCleaner;
  /** Keeps pages in notes and to-dos, through those parts' actions. */
  readonly handoff: PageHandoff;
  readonly homePage: () => string;
  /** The address a new tab opens, or `undefined` for Orbit's new tab page. */
  readonly newTabUrl: () => string | undefined;
  /** The search page in use, with `%s` where the words go; the user can change it at any time. */
  readonly searchUrl: () => string;
  readonly isPackaged: boolean;
  readonly platform: string;
  readonly logger: AppLogger;
}
