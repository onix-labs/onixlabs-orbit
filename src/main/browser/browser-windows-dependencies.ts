import type { SearchShortcut } from '@shared/browser/search-shortcut';

import type { EventPublisher } from '../ipc/event-publisher';
import type { AppLogger } from '../logging/app-logger';
import type { PopupHosts } from '../popups/popup-hosts';
import type { WebSessions } from '../web/web-sessions';
import type { AppWindows } from '../windows/app-windows';
import type { PageHandoff } from './actions/page-handoff';
import type { AppLinkHandler } from './app-links/app-link-handler';
import type { PagePromptHandler } from './page-prompts/page-prompt-handler';
import type { FileChooser } from './bookmarks/file-chooser';
import type { PopupBlocker } from './popup-blocking/popup-blocker';
import type { UserAgentPolicy } from './identity/user-agent-policy';
import type { BrowserProfiles } from './profiles/browser-profiles';
import type { PermissionPrompter } from './permissions/permission-prompter';
import type { BrowserSessionSetup } from './session/browser-session-setup';
import type { SessionRecorder } from './session/session-recorder';
import type { SignInWindowOpener } from './sign-in-window-opener';
import type { TabIdSource } from './tab-id-source';
import type { NowPlaying } from '../media/now-playing';
import type { LocalFileAccess } from './local-files/local-file-access';
import type { DockedAppPages } from './window/docked-app-pages';

/**
 * What the browser's windows work with.
 */
export interface BrowserWindowsDependencies {
  readonly windows: AppWindows;
  /** The docked apps windows show in place of their tabs. */
  readonly dockedPages: DockedAppPages;
  /** What every window's media player shows: each tab's page reports its sound here. */
  readonly nowPlaying: NowPlaying;
  /** The profiles, and what each one's windows browse with and keep. */
  readonly profiles: BrowserProfiles;
  readonly sessionSetup: BrowserSessionSetup;
  readonly webSessions: WebSessions;
  readonly prompter: PermissionPrompter;
  readonly popupHosts: PopupHosts;
  readonly events: EventPublisher;
  readonly ids: TabIdSource;
  readonly userAgents: UserAgentPolicy;
  readonly signInWindows: SignInWindowOpener;
  /** Makes the same for a private window, remembering its answers in memory only. */
  readonly privateAppLinks: () => AppLinkHandler;
  /** Asks the user what pages need them for: HTTP sign-in, leaving a page, a page that is stuck. */
  readonly prompts: PagePromptHandler;
  /** Asks where to save a page. */
  readonly files: FileChooser;
  /** Whether the user turned the developer tools on in Settings. */
  readonly developerTools: () => boolean;
  /** The local files the user opened, which ordinary windows' tabs may show. */
  readonly localFiles: LocalFileAccess;
  /** Makes the same for a private window, remembering its allowed sites in memory only. */
  readonly privatePopups: () => PopupBlocker;
  /** How long a tab goes unseen before it sleeps, in minutes, or 0 for never. */
  readonly sleepTabsAfterMinutes: () => number;
  /** The search shortcuts typed in the address bar (`w cats`). */
  readonly searchShortcuts: () => ReadonlyArray<SearchShortcut>;
  readonly recorder: SessionRecorder;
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
