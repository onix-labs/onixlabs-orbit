import type { BookmarkNode } from './bookmark-node';

/**
 * The whole bookmark tree: the bookmarks bar and the other bookmarks.
 */
export interface Bookmarks {
  readonly bar: BookmarkNode;
  readonly other: BookmarkNode;
}
