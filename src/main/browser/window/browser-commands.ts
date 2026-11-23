import type { TabId } from '@shared/browser/tab-id';

import type { BrowserWindowController } from './browser-window-controller';
import type { BrowsingDataChoice } from './browsing-data-choice';
import type { MoveTarget } from './move-target';
import type { PageView } from '../page-view';

/**
 * What a browser window asks of the browser as a whole.
 */
export abstract class BrowserCommands {
  public abstract openWindow(isPrivate: boolean): void;

  /** Opens a new window of the same kind (private or not) with one tab on an address. */
  public abstract openUrlInNewWindow(url: string, isPrivate: boolean): void;

  /** Moves a tab, its page still running, into a new window (where it was dropped, if dragged out). */
  public abstract moveTabToNewWindow(
    from: BrowserWindowController,
    tabId: TabId,
    at?: { readonly x: number; readonly y: number },
  ): boolean;

  /** Moves a tab, its page still running, into another window, at a place in its strip. */
  public abstract moveTabToWindow(tabId: TabId, to: BrowserWindowController, index?: number): boolean;

  /** Moves a tab to one of {@link windowsToMoveTo}. */
  public abstract moveTabToWindowId(tabId: TabId, windowId: number): boolean;

  /**
   * Asks where, then saves a page: as a web page (with its pictures and styles) or as a PDF.
   * @returns Returns `false` when the user cancelled.
   */
  public abstract savePage(view: PageView, title: string, isPdf: boolean): Promise<boolean>;

  /** The other windows a tab of this window can move to. */
  public abstract windowsToMoveTo(asking: BrowserWindowController): ReadonlyArray<MoveTarget>;

  /** Asks for a bookmarks file and imports it; answers with how many were imported. */
  public abstract importBookmarks(): Promise<number>;

  /** Asks where to save the bookmarks and saves them; answers `false` when cancelled. */
  public abstract exportBookmarks(): Promise<boolean>;

  public abstract clearBrowsingData(choice: BrowsingDataChoice): Promise<void>;

  /** Saves a page (its title and address) as a note; answers the note's title. */
  public abstract savePageToNotes(title: string, url: string): Promise<string>;

  /** Adds a page (its title and address) as a to-do; answers the to-do's title. */
  public abstract addPageAsTodo(title: string, url: string): Promise<string>;
}
