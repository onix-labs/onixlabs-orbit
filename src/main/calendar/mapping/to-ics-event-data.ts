import type { CalendarEvent } from '@shared/calendar/models/calendar-event';
import type { IcsEventData } from '@shared/calendar/ical/ics-event-data';

/**
 * Turns an event into what the iCalendar writer takes.
 * @param event The event.
 * @param sequence The SEQUENCE to write: one more than the server's, when the event changed.
 * @returns Returns the event data.
 */
export function toIcsEventData(event: CalendarEvent, sequence: number): IcsEventData {
  return {
    uid: event.uid,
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
    recurrence: event.recurrence,
    exceptionDates: event.exceptionDates,
    recurrenceDates: event.recurrenceDates,
    recurrenceId: event.recurrenceId,
    attendees: event.attendees,
    organizer: event.organizer,
    reminderMinutes: event.reminderMinutes,
    moreReminderMinutes: event.moreReminderMinutes,
    categories: event.categories,
    color: event.color,
    showAs: event.showAs,
    isPrivate: event.isPrivate,
    sequence,
    isCancelled: false,
    myResponse: event.myResponse,
    isInvitation: event.isInvitation,
  };
}
