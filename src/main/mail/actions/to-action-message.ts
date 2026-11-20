import type { MailMessageSummary } from '@shared/mail/mail-message-summary';

import type { MailActionMessage } from './mail-action-message';

/**
 * Describes a message for an agent.
 * @param message The message.
 * @returns Returns the description.
 */
export function toActionMessage(message: MailMessageSummary): MailActionMessage {
  return {
    accountId: message.accountId,
    messageId: message.id,
    threadId: message.threadId,
    fromName: message.from.name,
    fromAddress: message.from.address,
    subject: message.subject,
    preview: message.preview,
    receivedAt: message.receivedAt,
    isRead: message.isRead,
    isFlagged: message.isFlagged,
    hasAttachments: message.hasAttachments,
  };
}
