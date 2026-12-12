import type { CivilDate } from '../time/civil-date';
import { addDays } from '../time/add-days';
import { compareCivilDates } from '../time/compare-civil-dates';
import { formatCivilDate } from '../time/format-civil-date';
import { formatInstant } from '../time/format-instant';
import { instantFromZoned } from '../time/instant-from-zoned';
import { parseCivilDate } from '../time/parse-civil-date';
import { parseInstant } from '../time/parse-instant';
import { startOfDay } from '../time/start-of-day';
import { civilDateOf } from '../time/civil-date-of';
import { candidateDates } from './candidate-dates';
import { periodsBefore } from './periods-before';
import type { RecurrenceExpansion } from './recurrence-expansion';

/** A runaway rule (every day for a thousand years) stops here. */
const maximumPeriods: number = 50_000;

/**
 * The occurrences of a repeating event in a window, as their start times (ISO instants, or
 * `YYYY-MM-DD` for all-day events). Dates are found on the event's own wall clock and only then
 * turned into instants, so a weekly 09:00 London meeting stays at 09:00 across daylight saving.
 * DTSTART is always the first occurrence; COUNT counts occurrences before EXDATE removes any, and
 * RDATE adds starts beyond the rule (which COUNT doesn't count), as RFC 5545 says.
 * @param expansion The series and the window.
 * @returns Returns the starts, in order.
 */
export function expandRecurrence(expansion: RecurrenceExpansion): ReadonlyArray<string> {
  const fromRule: ReadonlyArray<string> = ruleStarts(expansion);
  const extras: ReadonlyArray<string> = (expansion.recurrenceDates ?? []).filter((text: string): boolean =>
    isExtraShown(text, expansion),
  );
  if (extras.length === 0) {
    return fromRule;
  }
  const sortKey: (text: string) => number = (text: string): number => {
    const instant: number | undefined = parseInstant(text);
    const date: CivilDate | undefined = parseCivilDate(text);
    return instant ?? (date === undefined ? 0 : startOfDay(date, expansion.viewTimeZone));
  };
  return [...new Set<string>([...fromRule, ...extras])].sort(
    (left: string, right: string): number => sortKey(left) - sortKey(right),
  );
}

/** Whether an RDATE start shows: not removed by an EXDATE, and overlapping the window. */
function isExtraShown(text: string, expansion: RecurrenceExpansion): boolean {
  if (expansion.isAllDay) {
    const date: CivilDate | undefined = parseCivilDate(text);
    if (date === undefined || expansion.exceptionDates.includes(text)) {
      return false;
    }
    return (
      startOfDay(date, expansion.viewTimeZone) < expansion.windowEnd &&
      startOfDay(addDays(date, expansion.length), expansion.viewTimeZone) > expansion.windowStart
    );
  }
  const start: number | undefined = parseInstant(text);
  if (start === undefined) {
    return false;
  }
  const isExcluded: boolean = expansion.exceptionDates.some(
    (exception: string): boolean => parseInstant(exception) === start,
  );
  return !isExcluded && start < expansion.windowEnd && start + expansion.length > expansion.windowStart;
}

function ruleStarts(expansion: RecurrenceExpansion): ReadonlyArray<string> {
  const { rule, firstStart, isAllDay, timeZone } = expansion;
  const first: CivilDate = { year: firstStart.year, month: firstStart.month, day: firstStart.day };
  const excluded: Set<string> = new Set<string>();
  const excludedDates: Set<string> = new Set<string>();
  for (const text of expansion.exceptionDates) {
    const instant: number | undefined = parseInstant(text);
    if (instant !== undefined) {
      excluded.add(String(instant));
      excludedDates.add(formatCivilDate(civilDateOf(instant, timeZone)));
    } else if (parseCivilDate(text) !== undefined) {
      excludedDates.add(text);
    }
  }
  const untilInstant: number | undefined = rule.until === undefined ? undefined : parseInstant(rule.until);
  const untilDate: CivilDate | undefined = rule.until === undefined ? undefined : parseCivilDate(rule.until);
  const starts: Array<string> = [];
  let produced: number = 0;
  const seen: Set<string> = new Set<string>();

  const untilDay: CivilDate | undefined =
    untilDate ?? (untilInstant === undefined ? undefined : civilDateOf(untilInstant, timeZone));
  // A date whose occurrence ends days before the window can be counted without placing it in a
  // zone, which is most of the work for a long-running series; two days' margin covers any offset.
  const spanDays: number = isAllDay ? expansion.length : Math.ceil(expansion.length / 86_400_000);
  const earliestDay: CivilDate = addDays(
    civilDateOf(expansion.windowStart, isAllDay ? expansion.viewTimeZone : timeZone),
    -2,
  );

  // Takes one date of the series; answers false once the series or the window has ended.
  const accept: (date: CivilDate) => boolean = (date: CivilDate): boolean => {
    if (rule.count !== undefined && produced >= rule.count) {
      return false;
    }
    const key: string = formatCivilDate(date);
    if (seen.has(key)) {
      return true;
    }
    seen.add(key);
    if (compareCivilDates(addDays(date, spanDays), earliestDay) < 0) {
      if (untilDay !== undefined && compareCivilDates(date, untilDay) > 0) {
        return false;
      }
      produced++;
      return true;
    }
    const start: number = isAllDay
      ? startOfDay(date, expansion.viewTimeZone)
      : instantFromZoned(
          { ...date, hour: firstStart.hour, minute: firstStart.minute, second: firstStart.second },
          timeZone,
        );
    const isPastUntil: boolean =
      !isAllDay && untilInstant !== undefined
        ? start > untilInstant
        : untilDay !== undefined && compareCivilDates(date, untilDay) > 0;
    if (isPastUntil || start >= expansion.windowEnd) {
      return false;
    }
    produced++;
    const isExcluded: boolean = isAllDay
      ? excludedDates.has(key)
      : excluded.has(String(start)) || (excluded.size === 0 && excludedDates.has(key));
    const end: number = isAllDay
      ? startOfDay(addDays(date, expansion.length), expansion.viewTimeZone)
      : start + expansion.length;
    if (!isExcluded && end > expansion.windowStart) {
      starts.push(isAllDay ? key : formatInstant(start));
    }
    return true;
  };

  if (!accept(first)) {
    return starts;
  }
  // Without a COUNT, the periods wholly before the window need not be visited at all.
  const skipped: number = rule.count === undefined ? periodsBefore(rule, first, earliestDay, spanDays) : 0;
  // Periods that produce nothing (the 31st of a short month) still move the series on, up to the cap.
  for (let index: number = skipped; index < maximumPeriods; index++) {
    const dates: ReadonlyArray<CivilDate> = candidateDates(rule, first, index);
    for (const date of dates) {
      if (compareCivilDates(date, first) <= 0) {
        continue;
      }
      if (!accept(date)) {
        return starts;
      }
    }
  }
  return starts;
}
