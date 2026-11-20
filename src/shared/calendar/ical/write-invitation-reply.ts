import type { CalendarAttendee } from '../models/calendar-attendee';
import type { ResponseStatus } from '../models/response-status';
import type { IcsEventData } from './ics-event-data';
import { writeIcsCalendar } from './write-ics-calendar';

/**
 * Writes the iTIP REPLY (RFC 5546) that answers an invitation: the event with only the user as an
 * attendee, and their answer. Mail sends it to the organiser; the calendar never sends it itself.
 * @param event The invitation.
 * @param attendee The user, as invited.
 * @param response The answer.
 * @param now Now, for DTSTAMP.
 * @returns Returns the text.
 */
export function writeInvitationReply(
  event: IcsEventData,
  attendee: CalendarAttendee,
  response: ResponseStatus,
  now: number,
): string {
  return writeIcsCalendar(
    [
      {
        event: {
          ...event,
          notes: '',
          recurrence: undefined,
          exceptionDates: [],
          reminderMinutes: undefined,
          attendees: [{ ...attendee, response }],
        },
      },
    ],
    { method: 'REPLY', now },
  );
}
