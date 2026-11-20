import { formatCivilDate } from '../time/format-civil-date';
import { formatInstant } from '../time/format-instant';
import { Weekday } from '../time/weekday';
import { parseIcsDateValue } from '../ical/parse-ics-date-value';
import { instantOfIcsDate } from '../ical/instant-of-ics-date';
import type { IcsDateValue } from '../ical/ics-date-value';
import type { RecurrenceDay } from '../models/recurrence-day';
import { RecurrenceFrequency } from '../models/recurrence-frequency';
import type { RecurrenceRule } from '../models/recurrence-rule';

const frequencies: ReadonlySet<string> = new Set<string>(Object.values(RecurrenceFrequency));
const weekdays: ReadonlySet<string> = new Set<string>(Object.values(Weekday));

function isFrequency(value: string): value is RecurrenceFrequency {
  return frequencies.has(value);
}

function isWeekday(value: string): value is Weekday {
  return weekdays.has(value);
}

function numbers(text: string | undefined): ReadonlyArray<number> {
  if (text === undefined || text === '') {
    return [];
  }
  return text
    .split(',')
    .map((part: string): number => Number(part))
    .filter((value: number): boolean => Number.isInteger(value) && value !== 0);
}

function days(text: string | undefined): ReadonlyArray<RecurrenceDay> {
  if (text === undefined || text === '') {
    return [];
  }
  const result: Array<RecurrenceDay> = [];
  for (const part of text.split(',')) {
    const match: RegExpExecArray | null = /^([+-]?\d{1,2})?([A-Z]{2})$/.exec(part.trim());
    const code: string | undefined = match?.[2];
    if (code === undefined || !isWeekday(code)) {
      continue;
    }
    const ordinal: number | undefined = match?.[1] === undefined ? undefined : Number(match[1]);
    result.push(ordinal === undefined || ordinal === 0 ? { weekday: code } : { weekday: code, ordinal });
  }
  return result;
}

/**
 * Reads an RRULE value (`FREQ=WEEKLY;INTERVAL=2;BYDAY=MO,WE`).
 * @param value The RRULE value.
 * @param isAllDay Whether the event is all-day, which decides how UNTIL is stored.
 * @param timeZone The event's zone, for an UNTIL written as a floating time.
 * @returns Returns the rule, or `undefined` for a rule Orbit cannot follow (unknown FREQ, or
 * hourly and finer).
 */
export function parseRecurrenceRule(value: string, isAllDay: boolean, timeZone: string): RecurrenceRule | undefined {
  const parts: Map<string, string> = new Map<string, string>();
  for (const part of value.split(';')) {
    const equals: number = part.indexOf('=');
    if (equals > 0) {
      parts.set(
        part.slice(0, equals).trim().toUpperCase(),
        part
          .slice(equals + 1)
          .trim()
          .toUpperCase(),
      );
    }
  }
  const frequency: string = parts.get('FREQ') ?? '';
  if (!isFrequency(frequency)) {
    return undefined;
  }
  const interval: number = Number(parts.get('INTERVAL') ?? '1');
  const count: number = Number(parts.get('COUNT') ?? 'NaN');
  const untilText: string | undefined = parts.get('UNTIL');
  const untilValue: IcsDateValue | undefined =
    untilText === undefined ? undefined : parseIcsDateValue(untilText, untilText.length === 8 ? { VALUE: 'DATE' } : {});
  let until: string | undefined;
  if (untilValue !== undefined) {
    until = isAllDay
      ? formatCivilDate(untilValue.wall)
      : formatInstant(
          untilValue.isDate
            ? instantOfIcsDate(
                { ...untilValue, isDate: false, wall: { ...untilValue.wall, hour: 23, minute: 59, second: 59 } },
                timeZone,
              )
            : instantOfIcsDate(untilValue, timeZone),
        );
  }
  const weekStart: string = parts.get('WKST') ?? Weekday.Monday;
  return {
    frequency,
    interval: Number.isInteger(interval) && interval > 0 ? Math.min(interval, 999) : 1,
    count: Number.isInteger(count) && count > 0 ? Math.min(count, 10_000) : undefined,
    until,
    byDay: days(parts.get('BYDAY')),
    byMonthDay: numbers(parts.get('BYMONTHDAY')).filter((day: number): boolean => Math.abs(day) <= 31),
    byMonth: numbers(parts.get('BYMONTH')).filter((month: number): boolean => month >= 1 && month <= 12),
    bySetPosition: numbers(parts.get('BYSETPOS')).filter((position: number): boolean => Math.abs(position) <= 366),
    weekStart: isWeekday(weekStart) ? weekStart : Weekday.Monday,
  };
}
