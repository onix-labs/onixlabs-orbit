/**
 * Where a message is on an IMAP server.
 */
export interface ImapMessageAddress {
  readonly path: string;
  readonly uidValidity: string;
  readonly uid: number;
}
