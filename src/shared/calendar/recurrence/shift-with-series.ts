import type { CivilDate } from '../time/civil-date';
import type { CivilDateTime } from '../time/civil-date-time';
import { civilDateFromDayNumber } from '../time/civil-date-from-day-number';
import { dayNumber } from '../time/day-number';
import { formatCivilDate } from '../time/format-civil-date';
import { formatInstant } from '../time/format-instant';
import { instantFromZoned } from '../time/instant-from-zoned';
import { parseCivilDate } from '../time/parse-civil-date';
import { parseInstant } from '../time/parse-instant';
import { zonedParts } from '../time/zoned-parts';

const allDayPattern: RegExp = /^\d{4}-\d{2}-\d{2}$/;

function wallSeconds(wall: CivilDateTime): number {
  return dayNumber(wall) * 86_400 + wall.hour * 3600 + wall.minute * 60 + wall.second;
}

function wallOfSeconds(seconds: number): CivilDateTime {
  const days: number = Math.floor(seconds / 86_400);
  const rest: number = seconds - days * 86_400;
  const date: CivilDate = civilDateFromDayNumber(days);
  return { ...date, hour: Math.floor(rest / 3600), minute: Math.floor((rest % 3600) / 60), second: rest % 60 };
}

/**
 * Moves one occurrence's original start (an EXDATE, or a changed occurrence's RECURRENCE-ID) by as
 * much as its series moved, on the series' own wall clock. Moving a weekly 10:00 meeting to 11:00
 * moves each of its 10:00 starts to 11:00 local time, whichever side of a clock change it falls;
 * moving it from Monday to Tuesday moves each one a day later. This is what Outlook and Apple's
 * Calendar do, so a week deleted or changed stays deleted or changed.
 * @param value The original start: an ISO instant, or `YYYY-MM-DD` for an all-day series.
 * @param from The series' first start before the move.
 * @param to The series' first start after it.
 * @param timeZone The series' zone.
 * @returns Returns the moved start, in the same form; the value unchanged when it can't be read.
 */
export function shiftWithSeries(value: string, from: string, to: string, timeZone: string): string {
  if (allDayPattern.test(value)) {
    const date: CivilDate | undefined = parseCivilDate(value);
    const fromDate: CivilDate | undefined = parseCivilDate(from.slice(0, 10));
    const toDate: CivilDate | undefined = parseCivilDate(to.slice(0, 10));
    if (date === undefined || fromDate === undefined || toDate === undefined) {
      return value;
    }
    return formatCivilDate(civilDateFromDayNumber(dayNumber(date) + dayNumber(toDate) - dayNumber(fromDate)));
  }
  const instant: number | undefined = parseInstant(value);
  const fromInstant: number | undefined = parseInstant(from);
  const toInstant: number | undefined = parseInstant(to);
  if (instant === undefined || fromInstant === undefined || toInstant === undefined) {
    return value;
  }
  const shift: number = wallSeconds(zonedParts(toInstant, timeZone)) - wallSeconds(zonedParts(fromInstant, timeZone));
  return formatInstant(instantFromZoned(wallOfSeconds(wallSeconds(zonedParts(instant, timeZone)) + shift), timeZone));
}
