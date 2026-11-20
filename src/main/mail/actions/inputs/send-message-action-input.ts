/**
 * The input of `mail.send-message`.
 */
export interface SendMessageActionInput {
  readonly accountId: string;
  readonly to: ReadonlyArray<string>;
  readonly cc: ReadonlyArray<string>;
  readonly subject: string;
  readonly body: string;
  readonly replyToMessageId?: string | undefined;
  readonly replyAll: boolean;
}
