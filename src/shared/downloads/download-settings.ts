/**
 * How downloads are saved. Kept in the downloads part's own table, not in the app-wide settings.
 */
export interface DownloadSettings {
  /** The folder files are saved in. */
  readonly folder: string;
  /** Ask where to save each file, starting in `folder`. */
  readonly askWhereToSave: boolean;
  /** Open a file once it has downloaded, unless it is dangerous. Off unless the user turns it on. */
  readonly openSafeFilesWhenDone: boolean;
}
