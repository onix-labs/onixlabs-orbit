import { htmlToText } from './html-to-text';
import type { OutgoingMail } from './outgoing-mail';
import { renderMailMarkdown } from './render-mail-markdown';

/**
 * The plain-text copy every message carries beside its HTML, for mail apps that show only text:
 * the plain text as written, or what the formatted message reads as without its formatting.
 * @param mail The message.
 * @returns Returns the text.
 */
export function outgoingText(mail: OutgoingMail): string {
  return mail.isPlainText === true ? mail.body : htmlToText(renderMailMarkdown(mail.body)).trim();
}
