/**
 * A message ready for Gmail: the RFC 5322 text, and the thread a reply belongs in.
 */
export interface GmailOutgoing {
  readonly mime: string;
  readonly threadId: string | undefined;
}
