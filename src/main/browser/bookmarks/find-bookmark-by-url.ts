import { BookmarkKind } from '@shared/browser/bookmark-kind';
import type { BookmarkNode } from '@shared/browser/bookmark-node';
import type { Bookmarks } from '@shared/browser/bookmarks';

/**
 * Finds the first bookmark of an address, anywhere in the tree.
 * @param bookmarks The tree.
 * @param url The address.
 * @returns Returns the bookmark, or `undefined`.
 */
export function findBookmarkByUrl(bookmarks: Bookmarks, url: string): BookmarkNode | undefined {
  const search: (node: BookmarkNode) => BookmarkNode | undefined = (node: BookmarkNode): BookmarkNode | undefined => {
    if (node.kind === BookmarkKind.Bookmark) {
      return node.url === url ? node : undefined;
    }
    for (const child of node.children) {
      const found: BookmarkNode | undefined = search(child);
      if (found !== undefined) {
        return found;
      }
    }
    return undefined;
  };
  return search(bookmarks.bar) ?? search(bookmarks.other);
}
