import type { AttendeeDraft } from '@shared/calendar/models/attendee-draft';
import type { CalendarAttendee } from '@shared/calendar/models/calendar-attendee';
import type { CalendarEvent } from '@shared/calendar/models/calendar-event';
import type { EventDraft } from '@shared/calendar/models/event-draft';

/**
 * The draft the event window sends for an event the user opened and changed. As the window does,
 * an occurrence Outlook or Google expanded is sent without a repeat.
 * @param event The event as Orbit has it.
 * @param changes What the user changed.
 * @returns Returns the draft.
 */
export function draftOfEvent(event: CalendarEvent, changes: Partial<EventDraft> = {}): EventDraft {
  return {
    calendarId: event.calendarId,
    title: event.title,
    location: event.location,
    notes: event.notes,
    notesHtml: event.notesHtml,
    onlineMeetingUrl: event.onlineMeetingUrl,
    isAllDay: event.isAllDay,
    start: event.start,
    end: event.end,
    timeZone: event.timeZone,
    endTimeZone: event.endTimeZone,
    recurrence: event.isSeriesInstance ? undefined : event.recurrence,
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
    ...changes,
  };
}
