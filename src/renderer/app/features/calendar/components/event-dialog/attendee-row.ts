import type { AttendeeDraft } from '@shared/calendar/models/attendee-draft';

/**
 * Someone on the event, as the dialog lists them.
 */
export interface AttendeeRow {
  readonly attendee: AttendeeDraft;
  readonly label: string;
  readonly status: string;
}
