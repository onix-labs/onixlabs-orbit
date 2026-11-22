import { escapeHtml } from './escape-html';
import type { OutgoingMail } from './outgoing-mail';
import { renderMailMarkdown } from './render-mail-markdown';

/**
 * The HTML a message is sent with: its Markdown rendered (any HTML in it escaped), or its plain
 * text as written, paragraph by paragraph.
 * @param mail The message.
 * @returns Returns the HTML.
 */
export function outgoingHtml(mail: OutgoingMail): string {
  if (mail.isPlainText !== true) {
    return renderMailMarkdown(mail.body, mail.inlineImages ?? []);
  }
  return mail.body
    .split(/\n{2,}/)
    .map((paragraph: string): string => `<p>${escapeHtml(paragraph).replace(/\n/g, '<br>')}</p>`)
    .join('');
}
