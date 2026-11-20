import { BookmarkKind } from '@shared/browser/bookmark-kind';
import type { BookmarkNode } from '@shared/browser/bookmark-node';
import type { Bookmarks } from '@shared/browser/bookmarks';

/**
 * Whether an address is bookmarked anywhere in the tree, for the star in the address bar.
 * @param bookmarks The tree.
 * @param url The address.
 * @returns Returns `true` when it is.
 */
export function containsBookmark(bookmarks: Bookmarks, url: string): boolean {
  const search: (node: BookmarkNode) => boolean = (node: BookmarkNode): boolean =>
    node.kind === BookmarkKind.Bookmark ? node.url === url : node.children.some(search);
  return search(bookmarks.bar) || search(bookmarks.other);
}
