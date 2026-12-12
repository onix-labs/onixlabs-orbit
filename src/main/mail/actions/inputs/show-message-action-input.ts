/**
 * The input of `mail.show-message`: the message, and what finds it again once it has moved.
 */
export interface ShowMessageActionInput {
  readonly accountId: string;
  readonly messageId: string;
  readonly subject: string;
  readonly from: string;
  readonly receivedAt: string;
}
