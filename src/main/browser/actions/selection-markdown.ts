import { escapeMarkdownText } from './escape-markdown-text';

/**
 * Text selected on a page, as a quote in a note's Markdown: each line of the selection (a
 * paragraph, a list item, a heading) a paragraph of the quote, escaped so it stays text.
 * @param selection The selected text, as Chromium gives it.
 * @returns Returns the Markdown, or an empty string when nothing but space was selected.
 */
export function selectionMarkdown(selection: string): string {
  const paragraphs: ReadonlyArray<string> = selection
    .split(/\r?\n/)
    .map((paragraph: string): string => paragraph.replace(/\s+/g, ' ').trim())
    .filter((paragraph: string): boolean => paragraph !== '');
  return paragraphs.map((paragraph: string): string => `> ${escapeMarkdownText(paragraph)}`).join('\n>\n');
}
