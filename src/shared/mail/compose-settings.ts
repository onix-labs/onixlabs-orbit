/**
 * How the user likes to write mail.
 */
export interface ComposeSettings {
  /** Write a reply below the quoted original rather than above it. */
  readonly isReplyBelowQuote: boolean;
  /** How long a sent message is held, to be taken back with Undo; 0 for not at all. */
  readonly undoSendSeconds: number;
}
