import { addDays } from '@shared/calendar/time/add-days';
import type { CivilDate } from '@shared/calendar/time/civil-date';
import type { CivilDateTime } from '@shared/calendar/time/civil-date-time';
import { instantFromZoned } from '@shared/calendar/time/instant-from-zoned';
import { zonedParts } from '@shared/calendar/time/zoned-parts';

const minutesPerDay: number = 1440;

/**
 * Moves an instant by minutes on the wall clock rather than on the stopwatch: 09:00 moved a day on
 * goes to 09:00 the next day even when the clocks change overnight, as the user dragged it. A time
 * the clocks skip lands where the zone puts it.
 * @param instant Milliseconds since the epoch.
 * @param minutes How far, on the wall clock; negative to go back.
 * @param timeZone The zone of the wall clock.
 * @returns Returns the moved instant.
 */
export function shiftInstant(instant: number, minutes: number, timeZone: string): number {
  const wall: CivilDateTime = zonedParts(instant, timeZone);
  const total: number = wall.hour * 60 + wall.minute + minutes;
  const days: number = Math.floor(total / minutesPerDay);
  const minuteOfDay: number = total - days * minutesPerDay;
  const date: CivilDate = addDays({ year: wall.year, month: wall.month, day: wall.day }, days);
  return instantFromZoned(
    { ...date, hour: Math.floor(minuteOfDay / 60), minute: minuteOfDay % 60, second: wall.second },
    timeZone,
  );
}
