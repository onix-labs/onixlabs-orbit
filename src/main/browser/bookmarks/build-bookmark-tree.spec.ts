import { BookmarkKind } from '@shared/browser/bookmark-kind';
import type { BookmarkNode } from '@shared/browser/bookmark-node';
import type { Bookmarks } from '@shared/browser/bookmarks';
import { describe, expect, it } from 'vitest';

import { buildBookmarkTree } from './build-bookmark-tree';

describe('buildBookmarkTree', (): void => {
  it('orders each folder by position and drops rows whose folder is gone', (): void => {
    const tree: Bookmarks = buildBookmarkTree([
      { id: 'bar', parentId: undefined, kind: BookmarkKind.Folder, title: 'Bar', url: undefined, position: 0 },
      { id: 'b', parentId: 'bar', kind: BookmarkKind.Bookmark, title: 'B', url: 'https://b.example/', position: 1 },
      { id: 'a', parentId: 'bar', kind: BookmarkKind.Bookmark, title: 'A', url: 'https://a.example/', position: 0 },
      {
        id: 'lost',
        parentId: 'gone',
        kind: BookmarkKind.Bookmark,
        title: 'Lost',
        url: 'https://x.example/',
        position: 0,
      },
    ]);
    expect(tree.bar.children.map((node: BookmarkNode): string => node.title)).toEqual(['A', 'B']);
    expect(tree.other).toMatchObject({ id: 'other', children: [] });
  });

  it('survives a folder that names itself as its parent', (): void => {
    const tree: Bookmarks = buildBookmarkTree([
      { id: 'bar', parentId: undefined, kind: BookmarkKind.Folder, title: 'Bar', url: undefined, position: 0 },
      { id: 'loop', parentId: 'loop', kind: BookmarkKind.Folder, title: 'Loop', url: undefined, position: 0 },
    ]);
    expect(tree.bar.children).toEqual([]);
  });
});
