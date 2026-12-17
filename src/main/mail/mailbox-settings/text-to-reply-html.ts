import { escapeHtml } from '@shared/mail/escape-html';

/**
 * Plain text as the HTML Outlook keeps an out-of-office reply in, keeping its line breaks.
 * @param text The reply.
 * @returns Returns the HTML.
 */
export function textToReplyHtml(text: string): string {
  return text === '' ? '' : escapeHtml(text).replace(/\r?\n/g, '<br>');
}
