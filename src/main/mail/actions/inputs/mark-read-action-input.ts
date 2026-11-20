/**
 * The input of `mail.mark-read`.
 */
export interface MarkReadActionInput {
  readonly accountId: string;
  readonly messageId: string;
  readonly isRead: boolean;
}
