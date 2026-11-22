import { renderMailMarkdown } from '@shared/mail/render-mail-markdown';
import createDOMPurify, { type Config, type DOMPurify } from 'dompurify';

/** Only the formatting the editor offers, and a link's address; nothing that loads or runs. */
const editorConfig: Config = {
  ALLOWED_TAGS: ['p', 'div', 'br', 'strong', 'b', 'em', 'i', 'ul', 'ol', 'li', 'blockquote', 'a'],
  ALLOWED_ATTR: ['href'],
  ALLOWED_URI_REGEXP: /^(?:https?:|mailto:)/i,
};

/**
 * The HTML the formatting editor shows for a message's Markdown: rendered as the main process
 * renders it to send, then cleaned to the editor's own few tags.
 * @param markdown The message as Markdown.
 * @returns Returns the HTML.
 */
export function mailEditorHtml(markdown: string): string {
  const purifier: DOMPurify = createDOMPurify(window);
  // A message that starts with a blank line (one that ends with a signature) keeps an empty line
  // at the top to write in, which Markdown alone would drop.
  const room: string = /^\s*\n/.test(markdown) ? '<div><br></div>' : '';
  return room + purifier.sanitize(renderMailMarkdown(markdown), editorConfig);
}
