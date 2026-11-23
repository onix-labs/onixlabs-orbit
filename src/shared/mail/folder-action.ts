/**
 * What can be done to everything in a folder at once.
 */
export enum FolderAction {
  /** Marks every unread message read. */
  MarkAllRead = 'mark-all-read',
  /** Deletes everything for good; only Deleted Items and Junk can be emptied. */
  Empty = 'empty',
}
