import type { ImapItem } from './imap-item';

/**
 * Messages listed from a mailbox, with the mailbox's UIDVALIDITY they belong to.
 */
export interface ImapListing {
  readonly uidValidity: string;
  readonly items: ReadonlyArray<ImapItem>;
}
