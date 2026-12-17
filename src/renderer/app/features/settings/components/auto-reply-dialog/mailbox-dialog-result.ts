/**
 * How the out-of-office and rules windows closed.
 */
export enum MailboxDialogResult {
  Closed = 'closed',
  Saved = 'saved',
  /** The account needs a permission it hasn't granted: sign in again to grant it. */
  Reconnect = 'reconnect',
}
