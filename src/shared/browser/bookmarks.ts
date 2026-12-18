import type { BookmarkNode } from './bookmark-node';

/**
 * The whole bookmark tree. Everything hangs from one folder, the root, which is never shown as a
 * folder: its children are the bookmarks and folders at the top of the list.
 */
export interface Bookmarks {
  readonly root: BookmarkNode;
}
