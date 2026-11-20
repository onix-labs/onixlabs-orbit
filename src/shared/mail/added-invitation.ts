/**
 * What adding a message's invitation to the calendar did.
 */
export interface AddedInvitation {
  readonly title: string;
  /** ISO 8601, or a date for an all-day event; empty for a cancellation. */
  readonly start: string;
  /** False when a calendar already had it (Outlook and iCloud add invitations themselves). */
  readonly isNew: boolean;
  /** True when the message cancelled the meeting and Orbit removed it. */
  readonly isCancelled: boolean;
}
