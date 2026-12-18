import { BookmarkKind } from '@shared/browser/bookmark-kind';
import type { BookmarkNode } from '@shared/browser/bookmark-node';
import type { Bookmarks } from '@shared/browser/bookmarks';

import { escapeHtml } from './escape-html';

/**
 * Writes the bookmarks in the HTML file format every browser imports (the Netscape bookmark file).
 * The root's children are written at the top of the file, so other browsers import them as they are,
 * without a folder round them.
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
  const write: (node: BookmarkNode, depth: number) => void = (node: BookmarkNode, depth: number): void => {
    const indent: string = '    '.repeat(depth);
    if (node.kind === BookmarkKind.Bookmark) {
      lines.push(`${indent}<DT><A HREF="${escapeHtml(node.url ?? '')}">${escapeHtml(node.title)}</A>`);
      return;
    }
    lines.push(`${indent}<DT><H3>${escapeHtml(node.title)}</H3>`);
    lines.push(`${indent}<DL><p>`);
    for (const child of node.children) {
      write(child, depth + 1);
    }
    lines.push(`${indent}</DL><p>`);
  };
  for (const child of bookmarks.root.children) {
    write(child, 1);
  }
  lines.push('</DL><p>');
  return `${lines.join('\n')}\n`;
}
