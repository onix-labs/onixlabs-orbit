import type { CalendarAttendee } from '@shared/calendar/models/calendar-attendee';
import { allReminderMinutes } from '@shared/calendar/models/all-reminder-minutes';
import type { CalendarEvent } from '@shared/calendar/models/calendar-event';
import { ShowAs } from '@shared/calendar/models/show-as';
import { formatRecurrenceRule } from '@shared/calendar/recurrence/format-recurrence-rule';
import { withJoinLink } from '@shared/calendar/text/with-join-link';

import type { RepeatChange } from '../../storage/repeat-change';
import type { GoogleAttendeeDto } from './google-attendee-dto';
import { googleColorIdOf } from './google-event-colors';
import type { GoogleReminderDto } from './google-reminder-dto';

/** Google takes at most five reminders of its own per event. */
const mostReminders: number = 5;

function timeOf(value: string, event: CalendarEvent, zone: string): Record<string, string> {
  return event.isAllDay ? { date: value.slice(0, 10) } : { dateTime: value, timeZone: zone };
}

/**
 * Writes an event as the JSON body Google's `events.insert` and `events.patch` take. Guests Google
 * already has (and room resources, which Orbit doesn't show) are kept as Google sent them, so their
 * answers and comments survive; Orbit changes only who is invited and who is optional.
 * @param event The event.
 * @param repeat The repeat to send: left out when `undefined`, so an update never touches a series'
 * pattern the user didn't change; a change with no rule stops the event repeating.
 * @param current The guests Google has now, for an event that exists.
 * @param currentReminders The event's own reminders as Google has them: email ones, which Orbit
 * doesn't show, are kept when the user changes the others.
 * @returns Returns the body.
 */
export function googleEventBody(
  event: CalendarEvent,
  repeat: RepeatChange | undefined,
  current: ReadonlyArray<GoogleAttendeeDto> = [],
  currentReminders: ReadonlyArray<GoogleReminderDto> = [],
): Record<string, unknown> {
  const notes: string =
    event.onlineMeetingUrl !== '' && !event.notes.includes(event.onlineMeetingUrl)
      ? `${event.notes}${event.notes === '' ? '' : '\n\n'}Join: ${event.onlineMeetingUrl}`
      : event.notes;
  const byEmail: ReadonlyMap<string, GoogleAttendeeDto> = new Map<string, GoogleAttendeeDto>(
    current.map((attendee: GoogleAttendeeDto): [string, GoogleAttendeeDto] => [
      (attendee.email ?? '').toLowerCase(),
      attendee,
    ]),
  );
  const attendees: ReadonlyArray<GoogleAttendeeDto> = [
    ...event.attendees.map((attendee: CalendarAttendee): GoogleAttendeeDto => ({
      ...(byEmail.get(attendee.email.toLowerCase()) ?? {}),
      email: attendee.email,
      ...(attendee.name === '' ? {} : { displayName: attendee.name }),
      optional: attendee.isOptional,
    })),
    ...current.filter((attendee: GoogleAttendeeDto): boolean => attendee.resource === true),
  ];
  const body: Record<string, unknown> = {
    summary: event.title,
    description: event.notesHtml === undefined ? notes : withJoinLink(event.notesHtml, event.onlineMeetingUrl),
    location: event.location,
    start: timeOf(event.start, event, event.timeZone),
    end: timeOf(event.end, event, event.endTimeZone ?? event.timeZone),
    attendees,
    reminders: {
      useDefault: false,
      overrides: [
        ...allReminderMinutes(event).map((minutes: number): GoogleReminderDto => ({ method: 'popup', minutes })),
        ...currentReminders.filter((reminder: GoogleReminderDto): boolean => reminder.method === 'email'),
      ].slice(0, mostReminders),
    },
  };
  if (event.showAs !== undefined) {
    body['transparency'] = event.showAs === ShowAs.Free ? 'transparent' : 'opaque';
  }
  body['visibility'] = event.isPrivate === true ? 'private' : 'default';
  body['colorId'] = googleColorIdOf(event.color);
  if (repeat !== undefined) {
    body['recurrence'] = repeat.rule === undefined ? [] : [`RRULE:${formatRecurrenceRule(repeat.rule)}`];
  }
  return body;
}
