import { BookmarkKind } from '@shared/browser/bookmark-kind';
import type { BookmarkNode } from '@shared/browser/bookmark-node';
import type { Bookmarks } from '@shared/browser/bookmarks';

/**
 * Every bookmark in the tree, folders left out, in tree order.
 * @param bookmarks The tree.
 * @returns Returns the bookmarks.
 */
export function flattenBookmarks(bookmarks: Bookmarks): ReadonlyArray<BookmarkNode> {
  const all: Array<BookmarkNode> = [];
  const walk: (node: BookmarkNode) => void = (node: BookmarkNode): void => {
    if (node.kind === BookmarkKind.Bookmark) {
      all.push(node);
    }
    node.children.forEach(walk);
  };
  walk(bookmarks.bar);
  walk(bookmarks.other);
  return all;
}
