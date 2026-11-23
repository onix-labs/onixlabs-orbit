/**
 * The narrowing a search can have besides its words, chosen as chips rather than typed as codes.
 * Each service gets them as its own search words.
 */
export interface MailSearchFilters {
  /** Words of the sender's name or address. */
  readonly from?: string | undefined;
  /** Words of a recipient's name or address. */
  readonly to?: string | undefined;
  readonly hasAttachment?: boolean | undefined;
  readonly isUnread?: boolean | undefined;
  readonly isFlagged?: boolean | undefined;
  /** On or after this day, `YYYY-MM-DD`. */
  readonly after?: string | undefined;
  /** Before this day, `YYYY-MM-DD`. */
  readonly before?: string | undefined;
}
