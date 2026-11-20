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
}
