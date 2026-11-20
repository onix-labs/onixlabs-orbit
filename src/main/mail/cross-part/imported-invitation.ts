/**
 * What mail reads from the answer of `calendar.import-invitation`: mail's own view of it, so
 * mail never imports the calendar's types.
 */
export interface ImportedInvitation {
  readonly eventId?: string | undefined;
  readonly title: string;
  readonly start: string;
  readonly isNew: boolean;
  readonly isCancelled: boolean;
}
