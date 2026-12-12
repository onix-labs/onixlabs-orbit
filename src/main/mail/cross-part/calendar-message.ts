import type { ItipMethod } from '@shared/calendar/ical/itip-method';
import type { MailAddress } from '@shared/mail/mail-address';

/**
 * An iTIP message sent by email (RFC 6047): an answer to an organiser, or an invitation, update
 * or cancellation to a meeting's attendees. A short note, and the calendar their calendar reads.
 */
export interface CalendarMessage {
  readonly to: ReadonlyArray<MailAddress>;
  readonly method: ItipMethod;
  readonly subject: string;
  readonly text: string;
  readonly ics: string;
}
