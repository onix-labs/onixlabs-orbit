import { addDays } from '@shared/calendar/time/add-days';
import type { CivilDate } from '@shared/calendar/time/civil-date';
import { civilDateOf } from '@shared/calendar/time/civil-date-of';
import { compareCivilDates } from '@shared/calendar/time/compare-civil-dates';
import { instantFromZoned } from '@shared/calendar/time/instant-from-zoned';
import { startOfDay } from '@shared/calendar/time/start-of-day';
import { weekdayOf } from '@shared/calendar/time/weekday-of';
import type { FreeSlot } from '@shared/calendar/requests/free-slot';

import type { BusyInterval } from './busy-interval';
import type { FreeTimeQuery } from './free-time-query';

const step: number = 15 * 60_000;

function atMinutes(date: CivilDate, minutes: number, timeZone: string): number {
  if (minutes >= 1440) {
    return startOfDay(addDays(date, 1), timeZone);
  }
  return instantFromZoned({ ...date, hour: Math.floor(minutes / 60), minute: minutes % 60, second: 0 }, timeZone);
}

/**
 * Finds free spans long enough for a meeting: each day of the range (in the user's zone, within
 * working hours if asked), less every busy span, with starts rounded up to the quarter hour.
 * @param query What to look for.
 * @returns Returns the free spans, earliest first, at most `limit` of them.
 */
export function findFreeSlots(query: FreeTimeQuery): ReadonlyArray<FreeSlot> {
  const duration: number = query.durationMinutes * 60_000;
  const busy: ReadonlyArray<BusyInterval> = [...query.busy].sort(
    (left: BusyInterval, right: BusyInterval): number => left.start - right.start,
  );
  const slots: Array<FreeSlot> = [];
  const last: CivilDate = civilDateOf(query.end - 1, query.timeZone);
  for (
    let date: CivilDate = civilDateOf(query.start, query.timeZone);
    compareCivilDates(date, last) <= 0 && slots.length < query.limit;
    date = addDays(date, 1)
  ) {
    if (query.workingHoursOnly && !query.workingDays.includes(weekdayOf(date))) {
      continue;
    }
    let from: number = Math.max(
      query.start,
      query.workingHoursOnly
        ? atMinutes(date, query.workingHoursStart, query.timeZone)
        : startOfDay(date, query.timeZone),
    );
    const to: number = Math.min(
      query.end,
      query.workingHoursOnly
        ? atMinutes(date, query.workingHoursEnd, query.timeZone)
        : startOfDay(addDays(date, 1), query.timeZone),
    );
    from = Math.ceil(from / step) * step;
    for (const interval of busy) {
      if (interval.end <= from || interval.start >= to) {
        continue;
      }
      if (interval.start - from >= duration) {
        slots.push({ start: new Date(from).toISOString(), end: new Date(interval.start).toISOString() });
      }
      from = Math.max(from, Math.ceil(interval.end / step) * step);
    }
    if (to - from >= duration) {
      slots.push({ start: new Date(from).toISOString(), end: new Date(to).toISOString() });
    }
  }
  return slots.slice(0, query.limit);
}
