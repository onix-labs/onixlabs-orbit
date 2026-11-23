/**
 * Where a mail search looks.
 */
export enum SearchScope {
  /** The folder showing (every inbox, for the unified inbox). */
  Folder = 'folder',
  /** The account of the folder showing. */
  Account = 'account',
  Everywhere = 'everywhere',
}
