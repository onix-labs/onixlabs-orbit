/**
 * What to look for in a mailbox: words anywhere, and filters.
 */
export interface ImapSearch {
  readonly text?: string | undefined;
  readonly from?: string | undefined;
  readonly to?: string | undefined;
  readonly isUnread?: boolean | undefined;
  readonly isFlagged?: boolean | undefined;
  readonly since?: Date | undefined;
  readonly before?: Date | undefined;
}
