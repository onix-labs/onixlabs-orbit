import type { CivilDate } from '@shared/calendar/time/civil-date';
import { civilDateOf } from '@shared/calendar/time/civil-date-of';
import { formatCivilDate } from '@shared/calendar/time/format-civil-date';
import { parseCivilDate } from '@shared/calendar/time/parse-civil-date';
import { parseInstant } from '@shared/calendar/time/parse-instant';
import { Weekday } from '@shared/calendar/time/weekday';
import { weekdayOf } from '@shared/calendar/time/weekday-of';
import { windowsTimeZoneFor } from '@shared/calendar/time/windows-time-zone-for';
import type { RecurrenceDay } from '@shared/calendar/models/recurrence-day';
import { RecurrenceFrequency } from '@shared/calendar/models/recurrence-frequency';
import type { RecurrenceRule } from '@shared/calendar/models/recurrence-rule';

const dayNames: ReadonlyMap<Weekday, string> = new Map<Weekday, string>([
  [Weekday.Sunday, 'sunday'],
  [Weekday.Monday, 'monday'],
  [Weekday.Tuesday, 'tuesday'],
  [Weekday.Wednesday, 'wednesday'],
  [Weekday.Thursday, 'thursday'],
  [Weekday.Friday, 'friday'],
  [Weekday.Saturday, 'saturday'],
]);
const indexNames: ReadonlyMap<number, string> = new Map<number, string>([
  [1, 'first'],
  [2, 'second'],
  [3, 'third'],
  [4, 'fourth'],
  [-1, 'last'],
]);

function dayName(weekday: Weekday): string {
  return dayNames.get(weekday) ?? 'monday';
}

function startDateOf(start: string, timeZone: string): CivilDate {
  const instant: number | undefined = parseInstant(start);
  return instant === undefined
    ? (parseCivilDate(start) ?? { year: 1970, month: 1, day: 1 })
    : civilDateOf(instant, timeZone);
}

/**
 * Writes a rule as Graph's `patternedRecurrence`.
 * @param rule The rule.
 * @param start The series' first start.
 * @param timeZone The series' zone.
 * @returns Returns the JSON body part.
 */
export function graphRecurrenceBody(rule: RecurrenceRule, start: string, timeZone: string): Record<string, unknown> {
  const first: CivilDate = startDateOf(start, timeZone);
  const ordinal: RecurrenceDay | undefined = rule.byDay.find(
    (day: RecurrenceDay): boolean => day.ordinal !== undefined,
  );
  const setPosition: number | undefined = rule.bySetPosition[0];
  const index: string | undefined = indexNames.get(ordinal?.ordinal ?? setPosition ?? 0);
  const days: ReadonlyArray<string> =
    rule.byDay.length > 0
      ? rule.byDay.map((day: RecurrenceDay): string => dayName(day.weekday))
      : [dayName(weekdayOf(first))];
  let pattern: Record<string, unknown>;
  switch (rule.frequency) {
    case RecurrenceFrequency.Daily:
      pattern = { type: 'daily', interval: rule.interval };
      break;
    case RecurrenceFrequency.Weekly:
      pattern = { type: 'weekly', interval: rule.interval, daysOfWeek: days, firstDayOfWeek: dayName(rule.weekStart) };
      break;
    case RecurrenceFrequency.Monthly:
      pattern =
        index !== undefined && rule.byDay.length > 0
          ? { type: 'relativeMonthly', interval: rule.interval, daysOfWeek: days, index }
          : { type: 'absoluteMonthly', interval: rule.interval, dayOfMonth: rule.byMonthDay[0] ?? first.day };
      break;
    case RecurrenceFrequency.Yearly:
      pattern =
        index !== undefined && rule.byDay.length > 0
          ? {
              type: 'relativeYearly',
              interval: rule.interval,
              daysOfWeek: days,
              index,
              month: rule.byMonth[0] ?? first.month,
            }
          : {
              type: 'absoluteYearly',
              interval: rule.interval,
              dayOfMonth: rule.byMonthDay[0] ?? first.day,
              month: rule.byMonth[0] ?? first.month,
            };
      break;
  }
  const range: Record<string, unknown> = {
    startDate: formatCivilDate(first),
    recurrenceTimeZone: windowsTimeZoneFor(timeZone),
    type: 'noEnd',
  };
  if (rule.count !== undefined) {
    range['type'] = 'numbered';
    range['numberOfOccurrences'] = rule.count;
  } else if (rule.until !== undefined) {
    range['type'] = 'endDate';
    range['endDate'] = formatCivilDate(startDateOf(rule.until, timeZone));
  }
  return { pattern, range };
}
