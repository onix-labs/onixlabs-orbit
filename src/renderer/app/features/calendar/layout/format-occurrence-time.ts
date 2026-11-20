import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';
import { eventTimeRange } from '@shared/calendar/recurrence/event-time-range';

import { formatTime } from './format-time';

/**
 * When an occurrence happens, for a list: "All day", or "09:30 – 09:45".
 * @param occurrence The occurrence.
 * @param timeZone The user's zone.
 * @returns Returns the text.
 */
export function formatOccurrenceTime(occurrence: CalendarOccurrence, timeZone: string): string {
  if (occurrence.isAllDay) {
    return 'All day';
  }
  return `${formatTime(eventTimeRange(occurrence.start, timeZone), timeZone)} – ${formatTime(eventTimeRange(occurrence.end, timeZone), timeZone)}`;
}
