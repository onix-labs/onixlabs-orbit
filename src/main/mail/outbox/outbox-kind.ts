/**
 * What a change waiting in the mail outbox does.
 */
export enum OutboxKind {
  /** A message to send. */
  Send = 'send',
  /** Something done to messages: archived, moved, deleted, marked or flagged. */
  Bulk = 'bulk',
}
