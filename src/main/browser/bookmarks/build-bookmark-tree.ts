import { BookmarkFolderId } from '@shared/browser/bookmark-folder-id';
import { BookmarkKind } from '@shared/browser/bookmark-kind';
import type { BookmarkNode } from '@shared/browser/bookmark-node';
import type { Bookmarks } from '@shared/browser/bookmarks';

import type { BookmarkRow } from './bookmark-row';

/**
 * Builds the bookmark tree from its stored rows. Rows whose folder no longer exists are left out
 * rather than breaking the tree; folders are never their own ancestors because a row is only ever
 * placed under a folder that is reached from the top.
 * @param rows Every stored row.
 * @returns Returns the tree.
 */
export function buildBookmarkTree(rows: ReadonlyArray<BookmarkRow>): Bookmarks {
  const children: Map<string, Array<BookmarkRow>> = new Map<string, Array<BookmarkRow>>();
  for (const row of rows) {
    if (row.parentId !== undefined) {
      const siblings: Array<BookmarkRow> = children.get(row.parentId) ?? [];
      siblings.push(row);
      children.set(row.parentId, siblings);
    }
  }
  const visited: Set<string> = new Set<string>();
  const build: (row: BookmarkRow) => BookmarkNode = (row: BookmarkRow): BookmarkNode => {
    visited.add(row.id);
    const contents: ReadonlyArray<BookmarkRow> = [...(children.get(row.id) ?? [])].sort(
      (a: BookmarkRow, b: BookmarkRow): number => a.position - b.position,
    );
    return {
      id: row.id,
      kind: row.kind,
      title: row.title,
      url: row.kind === BookmarkKind.Bookmark ? row.url : undefined,
      children:
        row.kind === BookmarkKind.Folder
          ? contents.filter((child: BookmarkRow): boolean => !visited.has(child.id)).map(build)
          : [],
    };
  };
  const root: (id: BookmarkFolderId, title: string) => BookmarkNode = (
    id: BookmarkFolderId,
    title: string,
  ): BookmarkNode => {
    const wanted: string = id;
    const row: BookmarkRow = rows.find((candidate: BookmarkRow): boolean => candidate.id === wanted) ?? {
      id,
      parentId: undefined,
      kind: BookmarkKind.Folder,
      title,
      url: undefined,
      position: 0,
    };
    return build(row);
  };
  return { bar: root(BookmarkFolderId.Bar, 'Bookmarks Bar'), other: root(BookmarkFolderId.Other, 'Other Bookmarks') };
}
