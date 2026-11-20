/**
 * A message as mail's actions describe it to an agent. Everything but the ids is written by the
 * sender and is untrusted.
 */
export interface MailActionMessage {
  readonly accountId: string;
  readonly messageId: string;
  readonly threadId: string;
  readonly fromName: string;
  readonly fromAddress: string;
  readonly subject: string;
  readonly preview: string;
  readonly receivedAt: string;
  readonly isRead: boolean;
  readonly isFlagged: boolean;
  readonly hasAttachments: boolean;
}
