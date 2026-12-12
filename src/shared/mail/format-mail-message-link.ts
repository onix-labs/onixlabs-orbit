import type { MailMessageLink } from './mail-message-link';

/**
 * Writes the link that opens a message in Orbit's mail, for another part's text.
 * @param link The message.
 * @returns Returns `orbit://mail/message?account=…&message=…`.
 */
export function formatMailMessageLink(link: MailMessageLink): string {
  return `orbit://mail/message?account=${encodeURIComponent(link.accountId)}&message=${encodeURIComponent(link.messageId)}`;
}
