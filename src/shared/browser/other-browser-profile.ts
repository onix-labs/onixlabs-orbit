/**
 * Another browser's profile found on this computer, which Orbit can import bookmarks and history
 * from. Named by an id the main process gave it; the renderer never sends a path.
 */
export interface OtherBrowserProfile {
  /** The browser and the profile's folder, such as `chrome/Default`. */
  readonly id: string;
  /** The browser's name, such as "Google Chrome". */
  readonly browser: string;
  /** The profile's name in that browser, such as "Person 1". */
  readonly profile: string;
  /** Whether Orbit can read it; Safari's files are protected by macOS. */
  readonly canImport: boolean;
  /** What the user can do instead, when Orbit can't read it. */
  readonly note?: string | undefined;
}

/** What to import from another browser's profile. */
export interface OtherBrowserImportRequest {
  readonly id: string;
  readonly bookmarks: boolean;
  readonly history: boolean;
}

/** What importing from another browser did. */
export interface OtherBrowserImportResult {
  readonly bookmarks: number;
  /** Bookmarks left out because Orbit had them already. */
  readonly skippedBookmarks: number;
  readonly visits: number;
  /** Why some or all of it couldn't be read, in words for the user. */
  readonly problem?: string | undefined;
  /** What was left out on purpose, in words for the user, such as Arc's unpinned tabs. */
  readonly note?: string | undefined;
}
