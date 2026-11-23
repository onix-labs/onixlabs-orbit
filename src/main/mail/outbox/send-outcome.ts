/**
 * What became of a message sent: gone, waiting for the connection, held for Undo, or set to go later.
 */
export enum SendOutcome {
  Sent = 'sent',
  Queued = 'queued',
  Held = 'held',
  Scheduled = 'scheduled',
}
