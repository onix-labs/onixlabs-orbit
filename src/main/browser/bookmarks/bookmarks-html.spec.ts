import { BookmarkKind } from '@shared/browser/bookmark-kind';
import type { Bookmarks } from '@shared/browser/bookmarks';
import { describe, expect, it } from 'vitest';

import { exportBookmarksHtml } from './export-bookmarks-html';
import type { ImportedBookmark } from './imported-bookmark';
import { parseBookmarksHtml } from './parse-bookmarks-html';

const bookmarks: Bookmarks = {
  root: {
    id: 'root',
    kind: BookmarkKind.Folder,
    title: 'Bookmarks',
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
};

describe('bookmarks files', (): void => {
  it('writes the file every browser imports, with the list at the top and no folder round it', (): void => {
    const html: string = exportBookmarksHtml(bookmarks);
    expect(html.startsWith('<!DOCTYPE NETSCAPE-Bookmark-file-1>')).toBe(true);
    expect(html).not.toContain('PERSONAL_TOOLBAR_FOLDER');
    expect(html).not.toContain('<H3>Bookmarks</H3>');
    expect(html).toContain(
      '<H1>Bookmarks</H1>\n<DL><p>\n    <DT><A HREF="https://a.example/?x=1&amp;y=2">Tom &amp; Jerry &lt;3</A>',
    );
    expect(html).toContain('    <DT><H3>Work</H3>');
  });

  it('reads back what it wrote', (): void => {
    expect(parseBookmarksHtml(exportBookmarksHtml(bookmarks))).toEqual<ReadonlyArray<ImportedBookmark>>([
      { title: 'Tom & Jerry <3', url: 'https://a.example/?x=1&y=2', children: [] },
      { title: 'Work', url: undefined, children: [{ title: 'Mail', url: 'https://mail.example/', children: [] }] },
    ]);
  });

  it('puts what was in another browser’s bar and other bookmarks at the top, keeping the user’s folders', (): void => {
    // As Chrome writes it: the bar marked as the toolbar folder, "Other bookmarks" by name only.
    const chrome: string = [
      '<DL><p>',
      '    <DT><H3 ADD_DATE="1" PERSONAL_TOOLBAR_FOLDER="true">Bookmarks bar</H3>',
      '    <DL><p>',
      '        <DT><A HREF="https://bar.example/">Bar</A>',
      '        <DT><H3>Other bookmarks</H3>',
      '        <DL><p>',
      '            <DT><A HREF="https://nested.example/">Nested</A>',
      '        </DL><p>',
      '    </DL><p>',
      '    <DT><H3 ADD_DATE="2">Other bookmarks</H3>',
      '    <DL><p>',
      '        <DT><A HREF="https://other.example/">Other</A>',
      '    </DL><p>',
      '    <DT><H3>Recipes</H3>',
      '    <DL><p>',
      '        <DT><A HREF="https://soup.example/">Soup</A>',
      '    </DL><p>',
      '</DL><p>',
    ].join('\n');
    expect(parseBookmarksHtml(chrome)).toEqual<ReadonlyArray<ImportedBookmark>>([
      { title: 'Bar', url: 'https://bar.example/', children: [] },
      {
        title: 'Other bookmarks',
        url: undefined,
        children: [{ title: 'Nested', url: 'https://nested.example/', children: [] }],
      },
      { title: 'Other', url: 'https://other.example/', children: [] },
      { title: 'Recipes', url: undefined, children: [{ title: 'Soup', url: 'https://soup.example/', children: [] }] },
    ]);
  });

  it('spills Firefox’s marked folders, whatever they are called', (): void => {
    const firefox: string = [
      '<DL><p>',
      '    <DT><A HREF="https://menu.example/">Menu</A>',
      '    <DT><H3 PERSONAL_TOOLBAR_FOLDER="true">Symbolleiste</H3>',
      '    <DL><p><DT><A HREF="https://toolbar.example/">Toolbar</A></DL><p>',
      '    <DT><H3 UNFILED_BOOKMARKS_FOLDER="true">Weitere Lesezeichen</H3>',
      '    <DL><p><DT><A HREF="https://unfiled.example/">Unfiled</A></DL><p>',
      '</DL><p>',
    ].join('\n');
    expect(parseBookmarksHtml(firefox).map((node: ImportedBookmark): string => node.title)).toEqual([
      'Menu',
      'Toolbar',
      'Unfiled',
    ]);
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
