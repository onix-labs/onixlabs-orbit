import type { WorkingHours } from '@shared/calendar/models/working-hours';
import { addDays } from '@shared/calendar/time/add-days';
import type { CivilDate } from '@shared/calendar/time/civil-date';
import { civilDateOf } from '@shared/calendar/time/civil-date-of';
import { compareCivilDates } from '@shared/calendar/time/compare-civil-dates';
import { instantFromZoned } from '@shared/calendar/time/instant-from-zoned';
import { startOfDay } from '@shared/calendar/time/start-of-day';
import { weekdayOf } from '@shared/calendar/time/weekday-of';

import type { BusyInterval } from '../free-time/busy-interval';

function at(date: CivilDate, minutes: number, timeZone: string): number {
  return minutes >= 1440
    ? startOfDay(addDays(date, 1), timeZone)
    : instantFromZoned({ ...date, hour: Math.floor(minutes / 60), minute: minutes % 60, second: 0 }, timeZone);
}

/**
 * The times outside someone's working hours over a span, on their own zone's clock: whole days
 * off, and the hours before and after work on working days. A meeting is never suggested in them.
 * @param hours Their working hours.
 * @param start The span's start, in milliseconds since the epoch.
 * @param end The span's end.
 * @returns Returns the spans, earliest first.
 */
export function outsideWorkingHours(hours: WorkingHours, start: number, end: number): ReadonlyArray<BusyInterval> {
  const spans: Array<BusyInterval> = [];
  const last: CivilDate = addDays(civilDateOf(end, hours.timeZone), 1);
  for (
    let date: CivilDate = addDays(civilDateOf(start, hours.timeZone), -1);
    compareCivilDates(date, last) <= 0;
    date = addDays(date, 1)
  ) {
    const dayStart: number = startOfDay(date, hours.timeZone);
    const dayEnd: number = startOfDay(addDays(date, 1), hours.timeZone);
    if (!hours.days.includes(weekdayOf(date)) || hours.end <= hours.start) {
      spans.push({ start: dayStart, end: dayEnd });
      continue;
    }
    spans.push({ start: dayStart, end: at(date, hours.start, hours.timeZone) });
    spans.push({ start: at(date, hours.end, hours.timeZone), end: dayEnd });
  }
  return spans.filter((span: BusyInterval): boolean => span.end > span.start && span.end > start && span.start < end);
}
