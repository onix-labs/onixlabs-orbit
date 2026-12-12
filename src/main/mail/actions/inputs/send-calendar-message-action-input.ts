import type { ItipMethod } from '@shared/calendar/ical/itip-method';

import type { CalendarMessageRecipient } from './calendar-message-recipient';

/**
 * The input of `mail.send-calendar-message`: an invitation, update, cancellation or answer, and
 * the account it goes from.
 */
export interface SendCalendarMessageActionInput {
  readonly accountId: string;
  readonly to: ReadonlyArray<CalendarMessageRecipient>;
  readonly method: ItipMethod;
  readonly subject: string;
  readonly text: string;
  readonly ics: string;
}
