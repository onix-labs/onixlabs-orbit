import type { PopupHost } from '../../popups/popup-host';
import type { BookmarkStore } from '../bookmarks/bookmark-store';
import type { SuggestionService } from '../suggestions/suggestion-service';
import type { TabManager } from '../tab-manager';
import type { BrowserCommands } from './browser-commands';
import type { ClipboardWriter } from './clipboard-writer';
import type { ShellEvents } from './shell-events';
import type { WindowShell } from './window-shell';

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
  /** The search page in use, with `%s` where the words go; the user can change it at any time. */
  readonly searchUrl: () => string;
  readonly isPrivate: boolean;
  readonly isPackaged: boolean;
  readonly platform: string;
}
