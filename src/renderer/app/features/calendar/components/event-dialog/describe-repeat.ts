import type { RecurrenceDay } from '@shared/calendar/models/recurrence-day';
import { RecurrenceFrequency } from '@shared/calendar/models/recurrence-frequency';
import type { RecurrenceRule } from '@shared/calendar/models/recurrence-rule';
import type { CivilDate } from '@shared/calendar/time/civil-date';
import { civilDateOf } from '@shared/calendar/time/civil-date-of';
import { parseCivilDate } from '@shared/calendar/time/parse-civil-date';
import { parseInstant } from '@shared/calendar/time/parse-instant';
import { Weekday } from '@shared/calendar/time/weekday';

const units: ReadonlyMap<RecurrenceFrequency, readonly [string, string]> = new Map<
  RecurrenceFrequency,
  readonly [string, string]
>([
  [RecurrenceFrequency.Daily, ['day', 'days']],
  [RecurrenceFrequency.Weekly, ['week', 'weeks']],
  [RecurrenceFrequency.Monthly, ['month', 'months']],
  [RecurrenceFrequency.Yearly, ['year', 'years']],
]);
const shortDays: ReadonlyMap<Weekday, string> = new Map<Weekday, string>([
  [Weekday.Monday, 'Mon'],
  [Weekday.Tuesday, 'Tue'],
  [Weekday.Wednesday, 'Wed'],
  [Weekday.Thursday, 'Thu'],
  [Weekday.Friday, 'Fri'],
  [Weekday.Saturday, 'Sat'],
  [Weekday.Sunday, 'Sun'],
]);
const longDays: ReadonlyMap<Weekday, string> = new Map<Weekday, string>([
  [Weekday.Monday, 'Monday'],
  [Weekday.Tuesday, 'Tuesday'],
  [Weekday.Wednesday, 'Wednesday'],
  [Weekday.Thursday, 'Thursday'],
  [Weekday.Friday, 'Friday'],
  [Weekday.Saturday, 'Saturday'],
  [Weekday.Sunday, 'Sunday'],
]);
const ordinals: ReadonlyMap<number, string> = new Map<number, string>([
  [1, 'first'],
  [2, 'second'],
  [3, 'third'],
  [4, 'fourth'],
  [5, 'fifth'],
  [-1, 'last'],
  [-2, 'second to last'],
]);
const months: ReadonlyArray<string> = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

function list(items: ReadonlyArray<string>): string {
  return items.length <= 1 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} and ${items.at(-1) ?? ''}`;
}

function monthName(month: number): string {
  return months[month - 1] ?? '';
}

function weekdayOfMonth(day: RecurrenceDay): string {
  return `the ${ordinals.get(day.ordinal ?? 1) ?? ''} ${longDays.get(day.weekday) ?? ''}`;
}

function endOf(rule: RecurrenceRule, start: CivilDate, timeZone: string): string {
  if (rule.count !== undefined) {
    return rule.count === 1 ? ', once' : `, ${String(rule.count)} times`;
  }
  if (rule.until === undefined) {
    return '';
  }
  const instant: number | undefined = parseInstant(rule.until);
  const until: CivilDate | undefined =
    instant === undefined ? parseCivilDate(rule.until) : civilDateOf(instant, timeZone);
  if (until === undefined) {
    return '';
  }
  const year: string = until.year === start.year ? '' : ` ${String(until.year)}`;
  return ` until ${String(until.day)} ${monthName(until.month)}${year}`;
}

/**
 * Says a repeat in words, as the event window shows it under the builder: "Every 2 weeks on Tue
 * and Thu until 1 March", "Every month on the last Friday, 10 times".
 * @param rule The rule.
 * @param start The series' first date.
 * @param timeZone The event's zone, which places an UNTIL time on a day.
 * @returns Returns the sentence.
 */
export function describeRepeat(rule: RecurrenceRule, start: CivilDate, timeZone: string): string {
  const [one, many] = units.get(rule.frequency) ?? ['', ''];
  const every: string = rule.interval === 1 ? `Every ${one}` : `Every ${String(rule.interval)} ${many}`;
  let on: string = '';
  switch (rule.frequency) {
    case RecurrenceFrequency.Daily:
      break;
    case RecurrenceFrequency.Weekly:
      on =
        rule.byDay.length === 0
          ? ''
          : ` on ${list(rule.byDay.map((day: RecurrenceDay): string => shortDays.get(day.weekday) ?? ''))}`;
      break;
    case RecurrenceFrequency.Monthly: {
      const day: RecurrenceDay | undefined = rule.byDay[0];
      on =
        day !== undefined
          ? ` on ${weekdayOfMonth(day)}`
          : ` on day ${list((rule.byMonthDay.length === 0 ? [start.day] : rule.byMonthDay).map(String))}`;
      break;
    }
    case RecurrenceFrequency.Yearly: {
      const day: RecurrenceDay | undefined = rule.byDay[0];
      const month: number = rule.byMonth[0] ?? start.month;
      on =
        day !== undefined
          ? ` on ${weekdayOfMonth(day)} of ${monthName(month)}`
          : ` on ${String(rule.byMonthDay[0] ?? start.day)} ${monthName(month)}`;
      break;
    }
  }
  return `${every}${on}${endOf(rule, start, timeZone)}`;
}
