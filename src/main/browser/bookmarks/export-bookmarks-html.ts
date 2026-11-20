import { BookmarkKind } from '@shared/browser/bookmark-kind';
import type { BookmarkNode } from '@shared/browser/bookmark-node';
import type { Bookmarks } from '@shared/browser/bookmarks';

import { escapeHtml } from './escape-html';

/**
 * Writes the bookmarks in the HTML file format every browser imports (the Netscape bookmark file).
 * The bookmarks bar is marked as the toolbar folder, so other browsers put it on their bar.
 * @param bookmarks The tree.
 * @returns Returns the file's text.
 */
export function exportBookmarksHtml(bookmarks: Bookmarks): string {
  const lines: Array<string> = [
    '<!DOCTYPE NETSCAPE-Bookmark-file-1>',
    '<!-- This is an automatically generated file. It will be read and overwritten. DO NOT EDIT! -->',
    '<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">',
    '<TITLE>Bookmarks</TITLE>',
    '<H1>Bookmarks</H1>',
    '<DL><p>',
  ];
  const write: (node: BookmarkNode, depth: number, isToolbar: boolean) => void = (
    node: BookmarkNode,
    depth: number,
    isToolbar: boolean,
  ): void => {
    const indent: string = '    '.repeat(depth);
    if (node.kind === BookmarkKind.Bookmark) {
      lines.push(`${indent}<DT><A HREF="${escapeHtml(node.url ?? '')}">${escapeHtml(node.title)}</A>`);
      return;
    }
    const toolbar: string = isToolbar ? ' PERSONAL_TOOLBAR_FOLDER="true"' : '';
    lines.push(`${indent}<DT><H3${toolbar}>${escapeHtml(node.title)}</H3>`);
    lines.push(`${indent}<DL><p>`);
    for (const child of node.children) {
      write(child, depth + 1, false);
    }
    lines.push(`${indent}</DL><p>`);
  };
  write(bookmarks.bar, 1, true);
  write(bookmarks.other, 1, false);
  lines.push('</DL><p>');
  return `${lines.join('\n')}\n`;
}
