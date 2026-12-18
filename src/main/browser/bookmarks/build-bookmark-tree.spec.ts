import { BookmarkKind } from '@shared/browser/bookmark-kind';
import type { BookmarkNode } from '@shared/browser/bookmark-node';
import type { Bookmarks } from '@shared/browser/bookmarks';
import { describe, expect, it } from 'vitest';

import { buildBookmarkTree } from './build-bookmark-tree';

describe('buildBookmarkTree', (): void => {
  it('orders each folder by position and drops rows whose folder is gone', (): void => {
    const tree: Bookmarks = buildBookmarkTree([
      { id: 'root', parentId: undefined, kind: BookmarkKind.Folder, title: 'Bookmarks', url: undefined, position: 0 },
      { id: 'b', parentId: 'root', kind: BookmarkKind.Bookmark, title: 'B', url: 'https://b.example/', position: 1 },
      { id: 'a', parentId: 'root', kind: BookmarkKind.Bookmark, title: 'A', url: 'https://a.example/', position: 0 },
      {
        id: 'lost',
        parentId: 'gone',
        kind: BookmarkKind.Bookmark,
        title: 'Lost',
        url: 'https://x.example/',
        position: 0,
      },
    ]);
    expect(tree.root.children.map((node: BookmarkNode): string => node.title)).toEqual(['A', 'B']);
  });

  it('makes an empty root when there is none', (): void => {
    expect(buildBookmarkTree([]).root).toMatchObject({ id: 'root', kind: BookmarkKind.Folder, children: [] });
  });

  it('survives a folder that names itself as its parent', (): void => {
    const tree: Bookmarks = buildBookmarkTree([
      { id: 'root', parentId: undefined, kind: BookmarkKind.Folder, title: 'Bookmarks', url: undefined, position: 0 },
      { id: 'loop', parentId: 'loop', kind: BookmarkKind.Folder, title: 'Loop', url: undefined, position: 0 },
    ]);
    expect(tree.root.children).toEqual([]);
  });
});
