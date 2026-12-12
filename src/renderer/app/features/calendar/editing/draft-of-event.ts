import type { AttendeeDraft } from '@shared/calendar/models/attendee-draft';
import type { CalendarAttendee } from '@shared/calendar/models/calendar-attendee';
import type { CalendarEvent } from '@shared/calendar/models/calendar-event';
import type { EventDraft } from '@shared/calendar/models/event-draft';

import type { EventTimes } from './event-times';

/**
 * What saving an event as it is would send, at the given times: the starting point for moving,
 * stretching, duplicating or putting an event back.
 * @param event The event as Orbit keeps it.
 * @param times When it should be.
 * @returns Returns the draft.
 */
export function draftOfEvent(event: CalendarEvent, times: EventTimes): EventDraft {
  return {
    calendarId: event.calendarId,
    title: event.title,
    location: event.location,
    notes: event.notes,
    notesHtml: event.notesHtml,
    onlineMeetingUrl: event.onlineMeetingUrl,
    isAllDay: times.isAllDay,
    start: times.start,
    end: times.end,
    timeZone: event.timeZone,
    endTimeZone: event.endTimeZone,
    recurrence: event.recurrence,
    // The draft carries who is invited, not how they answered.
    attendees: event.attendees.map((attendee: CalendarAttendee): AttendeeDraft => ({
      email: attendee.email,
      name: attendee.name,
      isOptional: attendee.isOptional,
    })),
    reminderMinutes: event.reminderMinutes,
    moreReminderMinutes: event.moreReminderMinutes,
    showAs: event.showAs,
    isPrivate: event.isPrivate,
    categories: event.categories,
    color: event.color,
  };
}
