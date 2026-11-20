/**
 * The input of `mail.flag-message`.
 */
export interface FlagMessageActionInput {
  readonly accountId: string;
  readonly messageId: string;
  readonly isFlagged: boolean;
}
