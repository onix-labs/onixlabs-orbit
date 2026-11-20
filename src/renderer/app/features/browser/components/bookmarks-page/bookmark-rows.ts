import type { BookmarkNode } from '@shared/browser/bookmark-node';
import type { Bookmarks } from '@shared/browser/bookmarks';

import type { BookmarkRow } from './bookmark-row';

/**
 * The bookmark tree as rows, folders before what is in them.
 * @param bookmarks The tree.
 * @returns Returns the rows.
 */
export function bookmarkRows(bookmarks: Bookmarks): ReadonlyArray<BookmarkRow> {
  const rows: Array<BookmarkRow> = [];
  const walk: (node: BookmarkNode, depth: number, parentId: string | undefined) => void = (
    node: BookmarkNode,
    depth: number,
    parentId: string | undefined,
  ): void => {
    rows.push({ node, depth, parentId });
    for (const child of node.children) {
      walk(child, depth + 1, node.id);
    }
  };
  walk(bookmarks.bar, 0, undefined);
  walk(bookmarks.other, 0, undefined);
  return rows;
}
