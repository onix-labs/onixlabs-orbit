import type { BookmarkActionKind } from './bookmark-action-kind';

/**
 * A change to the bookmarks, or a bookmark to open, asked for in the side panel. Which fields are
 * set depends on the kind: an address to open, a bookmark's new title and address, where it moves.
 */
export interface BookmarkAction {
  readonly kind: BookmarkActionKind;
  /** The bookmark or folder acted on. */
  readonly id?: string;
  readonly title?: string;
  readonly url?: string;
  /** The folder it goes into, for a move or a new folder. */
  readonly parentId?: string;
  /** Its place among the folder's other items, once it has left its old place, for a move. */
  readonly index?: number;
}
