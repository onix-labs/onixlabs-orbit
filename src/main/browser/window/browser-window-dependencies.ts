import type { PopupHost } from '../../popups/popup-host';
import type { BlockingControls } from '../blocking/blocking-controls';
import type { SiteControls } from '../cookies/site-controls';
import type { BookmarkStore } from '../bookmarks/bookmark-store';
import type { SuggestionService } from '../suggestions/suggestion-service';
import type { TabManager } from '../tab-manager';
import type { BrowserCommands } from './browser-commands';
import type { ClipboardWriter } from './clipboard-writer';
import type { ShellEvents } from './shell-events';
import type { WindowShell } from './window-shell';
import type { DockedAppPages } from './docked-app-pages';

/**
 * What one browser window works with.
 */
export interface BrowserWindowDependencies {
  readonly shell: WindowShell;
  readonly tabs: TabManager;
  readonly popups: PopupHost;
  readonly events: ShellEvents;
  readonly bookmarks: BookmarkStore;
  readonly suggestions: SuggestionService;
  readonly clipboard: ClipboardWriter;
  readonly commands: BrowserCommands;
  /** The docked app the window may be showing in place of its tabs. */
  readonly dockedPages: DockedAppPages;
  /** Ad and tracker blocking, as the shield menu changes it. */
  readonly blocking: BlockingControls;
  /** The page's site, as the padlock menu shows and changes it, in this window's session. */
  readonly site: SiteControls;
  /** The search page in use, with `%s` where the words go; the user can change it at any time. */
  readonly searchUrl: () => string;
  readonly isPrivate: boolean;
  /** The profile the window browses in. */
  readonly profileId: string;
  readonly isPackaged: boolean;
  /** Whether the user turned the developer tools on in Settings (offered in a packaged Orbit then). */
  readonly developerTools?: (() => boolean) | undefined;
  readonly platform: string;
}
