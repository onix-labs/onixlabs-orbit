import { BookmarkFolderId } from '@shared/browser/bookmark-folder-id';
import { BookmarkKind } from '@shared/browser/bookmark-kind';
import type { BookmarkNode } from '@shared/browser/bookmark-node';
import type { Bookmarks } from '@shared/browser/bookmarks';
import { describe, expect, it } from 'vitest';

import { findBookmarks } from './find-bookmarks';

function bookmark(id: string, title: string, url: string): BookmarkNode {
  return { id, kind: BookmarkKind.Bookmark, title, url, children: [] };
}

describe('findBookmarks', (): void => {
  const bookmarks: Bookmarks = {
    bar: {
      id: BookmarkFolderId.Bar,
      kind: BookmarkKind.Folder,
      title: 'Bookmarks Bar',
      url: undefined,
      children: [
        {
          id: 'work',
          kind: BookmarkKind.Folder,
          title: 'Work',
          url: undefined,
          children: [bookmark('gh', 'GitHub', 'https://github.com/')],
        },
      ],
    },
    other: {
      id: BookmarkFolderId.Other,
      kind: BookmarkKind.Folder,
      title: 'Other Bookmarks',
      url: undefined,
      children: [bookmark('news', 'BBC News', 'https://www.bbc.co.uk/news')],
    },
  };

  it('finds bookmarks by name or address, in any folder', (): void => {
    expect(findBookmarks(bookmarks, 'git').map((node: BookmarkNode): string => node.id)).toEqual(['gh']);
    expect(findBookmarks(bookmarks, 'bbc.co').map((node: BookmarkNode): string => node.id)).toEqual(['news']);
  });

  it('leaves folders out, even when their name matches', (): void => {
    expect(findBookmarks(bookmarks, 'work')).toEqual([]);
  });
});
