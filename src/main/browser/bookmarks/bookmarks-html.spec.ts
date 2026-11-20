import { BookmarkKind } from '@shared/browser/bookmark-kind';
import type { Bookmarks } from '@shared/browser/bookmarks';
import { describe, expect, it } from 'vitest';

import { exportBookmarksHtml } from './export-bookmarks-html';
import type { ImportedBookmark } from './imported-bookmark';
import { parseBookmarksHtml } from './parse-bookmarks-html';

const bookmarks: Bookmarks = {
  bar: {
    id: 'bar',
    kind: BookmarkKind.Folder,
    title: 'Bookmarks Bar',
    url: undefined,
    children: [
      {
        id: 'a',
        kind: BookmarkKind.Bookmark,
        title: 'Tom & Jerry <3',
        url: 'https://a.example/?x=1&y=2',
        children: [],
      },
      {
        id: 'f',
        kind: BookmarkKind.Folder,
        title: 'Work',
        url: undefined,
        children: [{ id: 'b', kind: BookmarkKind.Bookmark, title: 'Mail', url: 'https://mail.example/', children: [] }],
      },
    ],
  },
  other: { id: 'other', kind: BookmarkKind.Folder, title: 'Other Bookmarks', url: undefined, children: [] },
};

describe('bookmarks files', (): void => {
  it('writes the file every browser imports, with the bar as the toolbar folder', (): void => {
    const html: string = exportBookmarksHtml(bookmarks);
    expect(html.startsWith('<!DOCTYPE NETSCAPE-Bookmark-file-1>')).toBe(true);
    expect(html).toContain('<DT><H3 PERSONAL_TOOLBAR_FOLDER="true">Bookmarks Bar</H3>');
    expect(html).toContain('<DT><A HREF="https://a.example/?x=1&amp;y=2">Tom &amp; Jerry &lt;3</A>');
  });

  it('reads back what it wrote', (): void => {
    const [bar] = parseBookmarksHtml(exportBookmarksHtml(bookmarks));
    expect(bar).toEqual<ImportedBookmark>({
      title: 'Bookmarks Bar',
      url: undefined,
      children: [
        { title: 'Tom & Jerry <3', url: 'https://a.example/?x=1&y=2', children: [] },
        { title: 'Work', url: undefined, children: [{ title: 'Mail', url: 'https://mail.example/', children: [] }] },
      ],
    });
  });

  it('reads a file from another browser, leniently, keeping only web addresses', (): void => {
    const html: string = [
      '<dl><p>',
      '<dt><h3 ADD_DATE="1">Tools</h3>',
      '<dl>',
      '<dt><a href="https://git.example/" ADD_DATE="2">Git &#39;hub&#39;</a>',
      '<dt><a href="javascript:alert(1)">Bookmarklet</a>',
      '</dl>',
      '<dt><a href="file:///etc/passwd">Local</a>',
      '<DT><A HREF="http://plain.example/">Plain</A>',
    ].join('\n');
    expect(parseBookmarksHtml(html)).toEqual([
      { title: 'Tools', url: undefined, children: [{ title: "Git 'hub'", url: 'https://git.example/', children: [] }] },
      { title: 'Plain', url: 'http://plain.example/', children: [] },
    ]);
  });
});
