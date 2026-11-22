import type { RecurrenceDay } from '@shared/calendar/models/recurrence-day';
import { RecurrenceFrequency } from '@shared/calendar/models/recurrence-frequency';
import type { RecurrenceRule } from '@shared/calendar/models/recurrence-rule';
import type { CivilDate } from '@shared/calendar/time/civil-date';
import { formatCivilDate } from '@shared/calendar/time/format-civil-date';
import { formatInstant } from '@shared/calendar/time/format-instant';
import { instantFromZoned } from '@shared/calendar/time/instant-from-zoned';
import { parseCivilDate } from '@shared/calendar/time/parse-civil-date';
import { Weekday } from '@shared/calendar/time/weekday';

import type { GraphRecurrenceDto } from './graph-recurrence-dto';

const weekdays: ReadonlyMap<string, Weekday> = new Map<string, Weekday>([
  ['sunday', Weekday.Sunday],
  ['monday', Weekday.Monday],
  ['tuesday', Weekday.Tuesday],
  ['wednesday', Weekday.Wednesday],
  ['thursday', Weekday.Thursday],
  ['friday', Weekday.Friday],
  ['saturday', Weekday.Saturday],
]);
const indexes: ReadonlyMap<string, number> = new Map<string, number>([
  ['first', 1],
  ['second', 2],
  ['third', 3],
  ['fourth', 4],
  ['last', -1],
]);

/**
 * Reads Graph's `patternedRecurrence` back into Orbit's rule, the other way from
 * {@link graphRecurrenceBody}, so an Outlook series' repeat can be shown and changed.
 * @param dto The recurrence, as Graph sent it.
 * @param isAllDay Whether the series is all-day (its end date is then a date).
 * @param timeZone The series' zone, whose day the end date ends with.
 * @returns Returns the rule, or `undefined` for a pattern Graph has and Orbit doesn't know.
 */
export function graphRecurrenceRuleOf(
  dto: GraphRecurrenceDto,
  isAllDay: boolean,
  timeZone: string,
): RecurrenceRule | undefined {
  const { pattern, range } = dto;
  const days: ReadonlyArray<Weekday> = (pattern.daysOfWeek ?? []).flatMap((day: string): ReadonlyArray<Weekday> => {
    const weekday: Weekday | undefined = weekdays.get(day.toLowerCase());
    return weekday === undefined ? [] : [weekday];
  });
  const ordinal: number | undefined = indexes.get((pattern.index ?? 'first').toLowerCase());
  const relative: ReadonlyArray<RecurrenceDay> = days.map((weekday: Weekday): RecurrenceDay => ({ weekday, ordinal }));
  const base: RecurrenceRule = {
    frequency: RecurrenceFrequency.Daily,
    interval: Math.max(1, pattern.interval ?? 1),
    byDay: [],
    byMonthDay: [],
    byMonth: [],
    bySetPosition: [],
    weekStart: weekdays.get((pattern.firstDayOfWeek ?? 'monday').toLowerCase()) ?? Weekday.Monday,
  };
  let rule: RecurrenceRule;
  switch (pattern.type) {
    case 'daily':
      rule = base;
      break;
    case 'weekly':
      rule = {
        ...base,
        frequency: RecurrenceFrequency.Weekly,
        byDay: days.map((weekday: Weekday): RecurrenceDay => ({ weekday })),
      };
      break;
    case 'absoluteMonthly':
      rule = { ...base, frequency: RecurrenceFrequency.Monthly, byMonthDay: [pattern.dayOfMonth ?? 1] };
      break;
    case 'relativeMonthly':
      rule = { ...base, frequency: RecurrenceFrequency.Monthly, byDay: relative };
      break;
    case 'absoluteYearly':
      rule = {
        ...base,
        frequency: RecurrenceFrequency.Yearly,
        byMonth: [pattern.month ?? 1],
        byMonthDay: [pattern.dayOfMonth ?? 1],
      };
      break;
    case 'relativeYearly':
      rule = { ...base, frequency: RecurrenceFrequency.Yearly, byMonth: [pattern.month ?? 1], byDay: relative };
      break;
    default:
      return undefined;
  }
  if (range.type === 'numbered' && (range.numberOfOccurrences ?? 0) > 0) {
    return { ...rule, count: range.numberOfOccurrences ?? undefined };
  }
  const endDate: CivilDate | undefined = parseCivilDate(range.endDate ?? '');
  if (range.type === 'endDate' && endDate !== undefined) {
    // Graph's end date is the last day an occurrence may fall on, in the series' zone.
    return {
      ...rule,
      until: isAllDay
        ? formatCivilDate(endDate)
        : formatInstant(instantFromZoned({ ...endDate, hour: 23, minute: 59, second: 59 }, timeZone)),
    };
  }
  return rule;
}
