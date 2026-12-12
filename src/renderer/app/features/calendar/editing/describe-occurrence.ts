import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';
import { eventTimeRange } from '@shared/calendar/recurrence/event-time-range';
import { addDays } from '@shared/calendar/time/add-days';
import type { CivilDate } from '@shared/calendar/time/civil-date';
import { civilDateOf } from '@shared/calendar/time/civil-date-of';
import { compareCivilDates } from '@shared/calendar/time/compare-civil-dates';
import { parseCivilDate } from '@shared/calendar/time/parse-civil-date';

import { formatDate } from '../layout/format-date';
import { formatTime } from '../layout/format-time';

const longDate: Intl.DateTimeFormatOptions = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' };

/**
 * An event written out as text, for pasting into a message or a note: its title, when, where and
 * its meeting link, one to a line.
 * @param occurrence The occurrence copied.
 * @param timeZone The user's zone.
 * @returns Returns the text.
 */
export function describeOccurrence(occurrence: CalendarOccurrence, timeZone: string): string {
  return [occurrence.title, describeWhen(occurrence, timeZone), occurrence.location, occurrence.onlineMeetingUrl]
    .filter((line: string): boolean => line !== '')
    .join('\n');
}

function describeWhen(occurrence: CalendarOccurrence, timeZone: string): string {
  if (occurrence.isAllDay) {
    const first: CivilDate | undefined = parseCivilDate(occurrence.start);
    const after: CivilDate | undefined = parseCivilDate(occurrence.end);
    if (first === undefined) {
      return '';
    }
    const last: CivilDate = after === undefined ? first : addDays(after, -1);
    return compareCivilDates(last, first) <= 0
      ? formatDate(first, longDate)
      : `${formatDate(first, longDate)} – ${formatDate(last, longDate)}`;
  }
  const start: number = eventTimeRange(occurrence.start, timeZone);
  const end: number = eventTimeRange(occurrence.end, timeZone);
  const startDay: CivilDate = civilDateOf(start, timeZone);
  const endDay: CivilDate = civilDateOf(end, timeZone);
  if (compareCivilDates(startDay, endDay) === 0) {
    return `${formatDate(startDay, longDate)}, ${formatTime(start, timeZone)} – ${formatTime(end, timeZone)}`;
  }
  return `${formatDate(startDay, longDate)}, ${formatTime(start, timeZone)} – ${formatDate(endDay, longDate)}, ${formatTime(end, timeZone)}`;
}
