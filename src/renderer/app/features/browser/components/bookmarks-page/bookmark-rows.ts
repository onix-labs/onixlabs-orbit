import type { BookmarkNode } from '@shared/browser/bookmark-node';
import type { Bookmarks } from '@shared/browser/bookmarks';

import type { BookmarkRow } from './bookmark-row';

/**
 * The bookmark list as rows, folders before what is in them. The root isn't a row: its children are
 * the rows at the top.
 * @param bookmarks The tree.
 * @returns Returns the rows.
 */
export function bookmarkRows(bookmarks: Bookmarks): ReadonlyArray<BookmarkRow> {
  const rows: Array<BookmarkRow> = [];
  const walk: (node: BookmarkNode, depth: number, parentId: string) => void = (
    node: BookmarkNode,
    depth: number,
    parentId: string,
  ): void => {
    rows.push({ node, depth, parentId });
    for (const child of node.children) {
      walk(child, depth + 1, node.id);
    }
  };
  for (const child of bookmarks.root.children) {
    walk(child, 0, bookmarks.root.id);
  }
  return rows;
}
