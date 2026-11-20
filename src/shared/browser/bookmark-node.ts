import type { BookmarkKind } from './bookmark-kind';

/**
 * A bookmark or a folder in the bookmark tree. Folders hold their children in order.
 */
export interface BookmarkNode {
  readonly id: string;
  readonly kind: BookmarkKind;
  readonly title: string;
  /** The address, for a bookmark. */
  readonly url: string | undefined;
  /** The contents, for a folder. */
  readonly children: ReadonlyArray<BookmarkNode>;
}
