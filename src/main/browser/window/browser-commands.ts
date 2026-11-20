import type { BrowsingDataChoice } from './browsing-data-choice';

/**
 * What a browser window asks of the browser as a whole.
 */
export abstract class BrowserCommands {
  public abstract openWindow(isPrivate: boolean): void;

  /** Opens a new window of the same kind (private or not) with one tab on an address. */
  public abstract openUrlInNewWindow(url: string, isPrivate: boolean): void;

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
