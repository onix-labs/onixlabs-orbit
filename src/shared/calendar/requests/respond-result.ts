import type { CalendarEvent } from '../models/calendar-event';

/**
 * The answered invitation, and for an invitation kept only in Orbit (imported from an email) the
 * iTIP reply for mail to send to the organiser.
 */
export interface RespondResult {
  readonly event: CalendarEvent;
  readonly replyIcs?: string | undefined;
  readonly replyTo?: string | undefined;
  /** Mail sent the reply to the organiser, from the account the user was invited at. */
  readonly isReplySent?: boolean | undefined;
}
