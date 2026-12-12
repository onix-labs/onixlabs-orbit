import { type ArticleBlock, ArticleBlockKind, type PageArticle } from '@shared/web/page-article';

import { escapeMarkdownText } from './escape-markdown-text';
import type { PictureReferenceOf } from './picture-reference-of';

/**
 * Turns a page's article into Markdown for a note: headings, paragraphs, quotes, list items and
 * code, the text escaped so it stays text, and each picture kept (`![description](picture:<n>)`,
 * for notes to point at the copy it keeps) or left out.
 * @param article The article, as the page's preload pulled it out.
 * @param pictureOf The reference for the picture at an address, or `undefined` to leave it out.
 * @returns Returns the Markdown, one block after another.
 */
export function articleMarkdown(article: PageArticle, pictureOf: PictureReferenceOf): string {
  const lines: Array<string> = [];
  let isInList: boolean = false;
  for (const block of article.blocks) {
    const line: string | undefined = lineOf(block, pictureOf);
    if (line === undefined) {
      continue;
    }
    const isItem: boolean = block.kind === ArticleBlockKind.ListItem;
    // List items sit together; everything else is its own paragraph.
    lines.push(isItem && isInList ? '\n' : '\n\n', line);
    isInList = isItem;
  }
  return lines.join('').trim();
}

function lineOf(block: ArticleBlock, pictureOf: PictureReferenceOf): string | undefined {
  switch (block.kind) {
    case ArticleBlockKind.Heading:
      return `${'#'.repeat((block.level ?? 1) + 1)} ${escapeMarkdownText(block.text)}`;
    case ArticleBlockKind.Quote:
      return `> ${escapeMarkdownText(block.text)}`;
    case ArticleBlockKind.ListItem:
      return `- ${escapeMarkdownText(block.text)}`;
    case ArticleBlockKind.Code:
      return fenced(block.text);
    case ArticleBlockKind.Picture: {
      const reference: string | undefined = block.source === undefined ? undefined : pictureOf(block.source);
      return reference === undefined ? undefined : `![${escapeMarkdownText(block.text)}](${reference})`;
    }
    case ArticleBlockKind.Paragraph:
      return escapeMarkdownText(block.text);
  }
}

// A fence longer than any run of backticks inside, so the code can never close it early.
function fenced(code: string): string {
  const longest: number = Math.max(
    0,
    ...Array.from(code.matchAll(/`+/g), (run: RegExpMatchArray): number => run[0].length),
  );
  const fence: string = '`'.repeat(Math.max(3, longest + 1));
  return `${fence}\n${code}\n${fence}`;
}
