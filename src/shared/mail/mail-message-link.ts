/**
 * A message named by a link Orbit writes into another part's text (an event's notes), so the
 * message can be opened from there. The ids are as written; mail looks the message up, and a link
 * naming nothing it has opens nothing.
 */
export interface MailMessageLink {
  readonly accountId: string;
  readonly messageId: string;
}
