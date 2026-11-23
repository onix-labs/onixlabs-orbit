/**
 * Whether a message went at once, or waits in the outbox for the connection to come back.
 */
export enum SendOutcome {
  Sent = 'sent',
  Queued = 'queued',
}
