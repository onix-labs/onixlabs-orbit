import type { CalendarColor } from '@shared/calendar/models/calendar-color';
import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';
import type { ExpandedOccurrence } from '@shared/calendar/recurrence/expanded-occurrence';

/**
 * Turns an expanded occurrence into what the views draw.
 * @param occurrence The occurrence.
 * @param color Its calendar's colour.
 * @param categoryColor The colour of its categories in its account's list, if any (`#rrggbb`).
 * @returns Returns the occurrence.
 */
export function toOccurrence(
  occurrence: ExpandedOccurrence,
  color: CalendarColor,
  categoryColor?: string,
): CalendarOccurrence {
  const { event } = occurrence;
  return {
    eventId: event.id,
    calendarId: event.calendarId,
    uid: event.uid,
    occurrenceStart: occurrence.occurrenceStart,
    title: event.title,
    location: event.location,
    onlineMeetingUrl: event.onlineMeetingUrl,
    isAllDay: event.isAllDay,
    start: occurrence.start,
    end: occurrence.end,
    timeZone: event.timeZone,
    isRecurring:
      event.recurrence !== undefined ||
      (event.recurrenceDates ?? []).length > 0 ||
      event.recurrenceId !== undefined ||
      event.isSeriesInstance,
    isRepeatApproximate: event.recurrence?.original === undefined ? undefined : true,
    isInvitation: event.isInvitation,
    myResponse: event.myResponse,
    hasAttendees: event.attendees.length > 0,
    reminderMinutes: event.reminderMinutes,
    moreReminderMinutes: event.moreReminderMinutes,
    showAs: event.showAs,
    color: event.color ?? color,
    categories: event.categories,
    // The event's own colour comes first, as it is the user's choice for this one event.
    categoryColor: event.color === undefined ? categoryColor : undefined,
    isReadOnly: event.isReadOnly,
  };
}
