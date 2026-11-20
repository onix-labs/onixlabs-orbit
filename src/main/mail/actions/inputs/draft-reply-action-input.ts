/**
 * The input of `mail.draft-reply`.
 */
export interface DraftReplyActionInput {
  readonly accountId: string;
  readonly messageId: string;
  readonly body: string;
  readonly replyAll: boolean;
}
