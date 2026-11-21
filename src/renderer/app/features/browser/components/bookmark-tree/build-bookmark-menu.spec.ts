import { BookmarkFolderId } from '@shared/browser/bookmark-folder-id';
import { BookmarkKind } from '@shared/browser/bookmark-kind';
import type { BookmarkNode } from '@shared/browser/bookmark-node';
import type { MenuEntry } from '@shared/popups/menu-entry';
import { describe, expect, it } from 'vitest';

import { buildBookmarkMenu } from './build-bookmark-menu';

function ids(entries: ReadonlyArray<MenuEntry>): ReadonlyArray<string> {
  return entries.filter((entry: MenuEntry): boolean => entry.label !== '').map((entry: MenuEntry): string => entry.id);
}

describe('buildBookmarkMenu', (): void => {
  it('offers to open, edit and delete a bookmark', (): void => {
    const node: BookmarkNode = {
      id: 'a',
      kind: BookmarkKind.Bookmark,
      title: 'A',
      url: 'https://a.example/',
      children: [],
    };
    expect(ids(buildBookmarkMenu(node, false))).toEqual(['open', 'open-in-new-tab', 'edit', 'delete']);
  });

  it('offers to make a folder in, rename and delete a folder', (): void => {
    const node: BookmarkNode = { id: 'f', kind: BookmarkKind.Folder, title: 'Work', url: undefined, children: [] };
    expect(ids(buildBookmarkMenu(node, false))).toEqual(['new-folder', 'rename', 'delete']);
  });

  it('only offers a new folder in the fixed folders', (): void => {
    const node: BookmarkNode = {
      id: BookmarkFolderId.Bar,
      kind: BookmarkKind.Folder,
      title: 'Bar',
      url: undefined,
      children: [],
    };
    expect(ids(buildBookmarkMenu(node, true))).toEqual(['new-folder']);
  });
});
