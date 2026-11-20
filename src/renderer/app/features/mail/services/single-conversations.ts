import type { MailConversation } from '@shared/mail/mail-conversation';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';

/**
 * Shows each message on its own row, for when conversation view is off.
 * @param messages The messages, newest first.
 * @returns Returns one row per message.
 */
export function singleConversations(messages: ReadonlyArray<MailMessageSummary>): ReadonlyArray<MailConversation> {
  return messages.map((message: MailMessageSummary): MailConversation => ({
    latest: message,
    messages: [message],
    unreadCount: message.isRead ? 0 : 1,
    isFlagged: message.isFlagged,
    hasAttachments: message.hasAttachments,
  }));
}
