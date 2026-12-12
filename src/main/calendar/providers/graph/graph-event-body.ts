import type { CalendarAttendee } from '@shared/calendar/models/calendar-attendee';
import type { CalendarEvent } from '@shared/calendar/models/calendar-event';
import { ShowAs } from '@shared/calendar/models/show-as';
import { withJoinLink } from '@shared/calendar/text/with-join-link';
import { formatIcsDateTime } from '@shared/calendar/ical/format-ics-date-time';
import type { CivilDateTime } from '@shared/calendar/time/civil-date-time';
import { parseInstant } from '@shared/calendar/time/parse-instant';
import { windowsTimeZoneFor } from '@shared/calendar/time/windows-time-zone-for';
import { zonedParts } from '@shared/calendar/time/zoned-parts';

import type { RepeatChange } from '../../storage/repeat-change';
import { graphRecurrenceBody } from './graph-recurrence-body';

function wallTime(text: string, timeZone: string, isAllDay: boolean): string {
  if (isAllDay) {
    return `${text}T00:00:00`;
  }
  const parts: CivilDateTime = zonedParts(parseInstant(text) ?? 0, timeZone);
  const compact: string = formatIcsDateTime(parts, false);
  return `${compact.slice(0, 4)}-${compact.slice(4, 6)}-${compact.slice(6, 8)}T${compact.slice(9, 11)}:${compact.slice(11, 13)}:${compact.slice(13, 15)}`;
}

/**
 * Writes an event as the JSON body Graph takes to create or update one. Times go on the event's
 * own wall clock with its zone, so Outlook shows them as planned.
 * @param event The event.
 * @param repeat The repeat to send: left out when `undefined`, so an update never touches a series'
 * pattern the user didn't change; a change with no rule stops the event repeating.
 * @returns Returns the body.
 */
export function graphEventBody(event: CalendarEvent, repeat: RepeatChange | undefined): Record<string, unknown> {
  const zone: string = event.isAllDay ? 'UTC' : windowsTimeZoneFor(event.timeZone);
  // A flight ends on its destination's clock.
  const endZone: string = event.endTimeZone ?? event.timeZone;
  const notes: string =
    event.onlineMeetingUrl !== '' && !event.notes.includes(event.onlineMeetingUrl)
      ? `${event.notes}${event.notes === '' ? '' : '\n\n'}Join: ${event.onlineMeetingUrl}`
      : event.notes;
  const body: Record<string, unknown> = {
    subject: event.title,
    body:
      event.notesHtml === undefined
        ? { contentType: 'text', content: notes }
        : { contentType: 'html', content: withJoinLink(event.notesHtml, event.onlineMeetingUrl) },
    start: { dateTime: wallTime(event.start, event.timeZone, event.isAllDay), timeZone: zone },
    end: {
      dateTime: wallTime(event.end, endZone, event.isAllDay),
      timeZone: event.isAllDay ? 'UTC' : windowsTimeZoneFor(endZone),
    },
    isAllDay: event.isAllDay,
    location: { displayName: event.location },
    attendees: event.attendees.map((attendee: CalendarAttendee): Record<string, unknown> => ({
      emailAddress: { address: attendee.email, name: attendee.name },
      type: attendee.isOptional ? 'optional' : 'required',
    })),
    isReminderOn: event.reminderMinutes !== undefined,
    reminderMinutesBeforeStart: event.reminderMinutes ?? 0,
    sensitivity: event.isPrivate === true ? 'private' : 'normal',
    categories: event.categories ?? [],
  };
  if (event.showAs !== undefined) {
    body['showAs'] = {
      [ShowAs.Busy]: 'busy',
      [ShowAs.Free]: 'free',
      [ShowAs.Tentative]: 'tentative',
      [ShowAs.Away]: 'oof',
    }[event.showAs];
  }
  if (repeat !== undefined) {
    body['recurrence'] =
      repeat.rule === undefined ? null : graphRecurrenceBody(repeat.rule, event.start, event.timeZone);
  }
  return body;
}
