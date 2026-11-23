import { htmlToMailMarkdown } from './html-to-mail-markdown';

/**
 * Turns plain text into Markdown that says exactly that text, as when the user leaves plain text
 * for the formatting editor: every character Markdown would read as formatting is escaped.
 * @param text The text.
 * @returns Returns the Markdown.
 */
export function textToMailMarkdown(text: string): string {
  const holder: HTMLDivElement = document.createElement('div');
  for (const line of text.split(/\r?\n/)) {
    const div: HTMLDivElement = document.createElement('div');
    div.textContent = line;
    holder.appendChild(div);
  }
  return htmlToMailMarkdown(holder);
}
