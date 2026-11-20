import { BookmarkKind } from '@shared/browser/bookmark-kind';
import type { BookmarkNode } from '@shared/browser/bookmark-node';
import type { Bookmarks } from '@shared/browser/bookmarks';

import type { BookmarkFolderOption } from './bookmark-folder-option';

/**
 * Every folder in the tree, with its path, for choosing where a bookmark goes.
 * @param bookmarks The tree.
 * @returns Returns the folders, in tree order.
 */
export function flattenBookmarkFolders(bookmarks: Bookmarks): ReadonlyArray<BookmarkFolderOption> {
  const folders: Array<BookmarkFolderOption> = [];
  const walk: (node: BookmarkNode, path: string) => void = (node: BookmarkNode, path: string): void => {
    if (node.kind !== BookmarkKind.Folder) {
      return;
    }
    const label: string = path === '' ? node.title : `${path} › ${node.title}`;
    folders.push({ id: node.id, label });
    for (const child of node.children) {
      walk(child, label);
    }
  };
  walk(bookmarks.bar, '');
  walk(bookmarks.other, '');
  return folders;
}
