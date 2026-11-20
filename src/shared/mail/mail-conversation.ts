import type { MailMessageSummary } from './mail-message-summary';

/**
 * Messages of one conversation, newest first, as the message list groups them.
 */
export interface MailConversation {
  /** The newest message, which the row shows. */
  readonly latest: MailMessageSummary;
  readonly messages: ReadonlyArray<MailMessageSummary>;
  readonly unreadCount: number;
  readonly isFlagged: boolean;
  readonly hasAttachments: boolean;
}
