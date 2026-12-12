import { NoteMarkdown } from '@shared/notes/markdown/note-markdown';
import { describe, expect, it } from 'vitest';

import { escapeMarkdownText } from './escape-markdown-text';

function shown(text: string): string {
  return new NoteMarkdown().toHtml(escapeMarkdownText(text), {
    allowHtml: true,
    resolveAttachment: (): undefined => undefined,
  });
}

describe('escapeMarkdownText', (): void => {
  it.each([
    ['# Heading', '<p># Heading</p>\n'],
    ['- item', '<p>- item</p>\n'],
    ['1. first', '<p>1. first</p>\n'],
    ['> quote', '<p>&gt; quote</p>\n'],
    ['**bold** _it_ `code` ~~gone~~', '<p>**bold** _it_ `code` ~~gone~~</p>\n'],
    ['![p](https://t.example/p.gif)', '<p>![p](<a href="https://t.example/p.gif">https://t.example/p.gif</a>)</p>\n'],
    ['<script>x()</script>', '<p>&lt;script&gt;x()&lt;/script&gt;</p>\n'],
    ['[[Note]] | a', '<p>[[Note]] | a</p>\n'],
  ])('keeps %s as text', (text: string, html: string): void => {
    expect(shown(text)).toBe(html);
  });
});
