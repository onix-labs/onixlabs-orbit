import { BookmarkKind } from '@shared/browser/bookmark-kind';
import type { BookmarkNode } from '@shared/browser/bookmark-node';
import type { Bookmarks } from '@shared/browser/bookmarks';

/**
 * The bookmarks whose name or address holds the words searched for, wherever they are filed.
 * @param bookmarks The tree.
 * @param query What was typed, in lower case and trimmed.
 * @returns Returns the matching bookmarks, folders left out, in tree order.
 */
export function findBookmarks(bookmarks: Bookmarks, query: string): ReadonlyArray<BookmarkNode> {
  const found: Array<BookmarkNode> = [];
  const visit: (node: BookmarkNode) => void = (node: BookmarkNode): void => {
    if (node.kind === BookmarkKind.Bookmark) {
      if (node.title.toLowerCase().includes(query) || (node.url ?? '').toLowerCase().includes(query)) {
        found.push(node);
      }
      return;
    }
    node.children.forEach(visit);
  };
  visit(bookmarks.bar);
  visit(bookmarks.other);
  return found;
}
