import { formatIcsDate } from '../ical/format-ics-date';
import { formatIcsDateTime } from '../ical/format-ics-date-time';
import type { RecurrenceDay } from '../models/recurrence-day';
import type { RecurrenceRule } from '../models/recurrence-rule';
import { parseCivilDate } from '../time/parse-civil-date';
import { parseInstant } from '../time/parse-instant';
import { Weekday } from '../time/weekday';
import { zonedParts } from '../time/zoned-parts';

function day(entry: RecurrenceDay): string {
  return `${entry.ordinal === undefined ? '' : String(entry.ordinal)}${entry.weekday}`;
}

/**
 * Writes a rule as an RRULE value. UNTIL is written in UTC for timed events and as a DATE for
 * all-day ones, as RFC 5545 requires. A rule Orbit only partly follows is written as it came.
 * @param rule The rule.
 * @returns Returns the value.
 */
export function formatRecurrenceRule(rule: RecurrenceRule): string {
  if (rule.original !== undefined) {
    return rule.original;
  }
  const parts: Array<string> = [`FREQ=${rule.frequency}`];
  if (rule.interval > 1) {
    parts.push(`INTERVAL=${String(rule.interval)}`);
  }
  if (rule.count !== undefined) {
    parts.push(`COUNT=${String(rule.count)}`);
  } else if (rule.until !== undefined) {
    const date: ReturnType<typeof parseCivilDate> = parseCivilDate(rule.until);
    const instant: number | undefined = parseInstant(rule.until);
    if (date !== undefined && /^\d{4}-\d{2}-\d{2}$/.test(rule.until)) {
      parts.push(`UNTIL=${formatIcsDate(date)}`);
    } else if (instant !== undefined) {
      parts.push(`UNTIL=${formatIcsDateTime(zonedParts(instant, 'UTC'), true)}`);
    }
  }
  if (rule.byMonth.length > 0) {
    parts.push(`BYMONTH=${rule.byMonth.join(',')}`);
  }
  if ((rule.byWeekNumber ?? []).length > 0) {
    parts.push(`BYWEEKNO=${(rule.byWeekNumber ?? []).join(',')}`);
  }
  if ((rule.byYearDay ?? []).length > 0) {
    parts.push(`BYYEARDAY=${(rule.byYearDay ?? []).join(',')}`);
  }
  if (rule.byMonthDay.length > 0) {
    parts.push(`BYMONTHDAY=${rule.byMonthDay.join(',')}`);
  }
  if (rule.byDay.length > 0) {
    parts.push(`BYDAY=${rule.byDay.map(day).join(',')}`);
  }
  if (rule.bySetPosition.length > 0) {
    parts.push(`BYSETPOS=${rule.bySetPosition.join(',')}`);
  }
  if (rule.weekStart !== Weekday.Monday) {
    parts.push(`WKST=${rule.weekStart}`);
  }
  return parts.join(';');
}
