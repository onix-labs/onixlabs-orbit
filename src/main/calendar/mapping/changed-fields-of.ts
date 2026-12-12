import { allReminderMinutes } from '@shared/calendar/models/all-reminder-minutes';
import type { CalendarAttendee } from '@shared/calendar/models/calendar-attendee';
import type { CalendarEvent } from '@shared/calendar/models/calendar-event';

import { EventField } from '../storage/event-field';

function attendeesKey(attendees: ReadonlyArray<CalendarAttendee>): string {
  return attendees
    .map((attendee: CalendarAttendee): string => `${attendee.email}|${attendee.name}|${String(attendee.isOptional)}`)
    .sort()
    .join('\n');
}

/**
 * Which parts of an event an edit changed.
 * @param before The event before the edit.
 * @param after The event after it.
 * @returns Returns the parts, in a fixed order.
 */
export function changedFieldsOf(before: CalendarEvent, after: CalendarEvent): ReadonlyArray<EventField> {
  const changes: ReadonlyArray<readonly [EventField, boolean]> = [
    [EventField.Title, before.title !== after.title],
    [EventField.Location, before.location !== after.location],
    [
      EventField.Notes,
      before.notes !== after.notes ||
        (before.notesHtml ?? '') !== (after.notesHtml ?? '') ||
        before.onlineMeetingUrl !== after.onlineMeetingUrl,
    ],
    [
      EventField.Times,
      before.start !== after.start ||
        before.end !== after.end ||
        before.isAllDay !== after.isAllDay ||
        before.timeZone !== after.timeZone ||
        (before.endTimeZone ?? before.timeZone) !== (after.endTimeZone ?? after.timeZone),
    ],
    [EventField.Attendees, attendeesKey(before.attendees) !== attendeesKey(after.attendees)],
    [EventField.Reminder, allReminderMinutes(before).join() !== allReminderMinutes(after).join()],
    [EventField.ShowAs, before.showAs !== after.showAs],
    [EventField.Privacy, (before.isPrivate ?? false) !== (after.isPrivate ?? false)],
    [EventField.Categories, (before.categories ?? []).join('\n') !== (after.categories ?? []).join('\n')],
    [EventField.Color, before.color !== after.color],
  ];
  return changes
    .filter(([, changed]: readonly [EventField, boolean]): boolean => changed)
    .map(([field]: readonly [EventField, boolean]): EventField => field);
}
