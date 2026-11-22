import type { CalendarEvent } from '@shared/calendar/models/calendar-event';
import { RecurrenceFrequency } from '@shared/calendar/models/recurrence-frequency';
import type { RecurrenceRule } from '@shared/calendar/models/recurrence-rule';
import { parseCivilDate } from '@shared/calendar/time/parse-civil-date';
import { parseInstant } from '@shared/calendar/time/parse-instant';
import type { CivilDate } from '@shared/calendar/time/civil-date';

const day: number = 86_400_000;
const periodDays: ReadonlyMap<RecurrenceFrequency, number> = new Map<RecurrenceFrequency, number>([
  [RecurrenceFrequency.Daily, 1],
  [RecurrenceFrequency.Weekly, 7],
  [RecurrenceFrequency.Monthly, 31],
  [RecurrenceFrequency.Yearly, 366],
]);
/**
 * A counted rule may skip periods (the 31st in short months, 29 February); this many periods per
 * occurrence covers every rule Orbit follows, so the bound is never too early.
 */
const periodsPerOccurrence: number = 12;

function instantOf(text: string, isEnd: boolean): number | undefined {
  const instant: number | undefined = parseInstant(text);
  if (instant !== undefined) {
    return instant;
  }
  const date: CivilDate | undefined = parseCivilDate(text);
  // A date is placed by the viewer's zone; a day either way covers every zone.
  return date === undefined ? undefined : Date.UTC(date.year, date.month - 1, date.day) + (isEnd ? day : -day);
}

function ruleEnd(rule: RecurrenceRule, start: number): number | undefined {
  if (rule.until !== undefined) {
    return instantOf(rule.until, true);
  }
  if (rule.count !== undefined) {
    return start + rule.count * rule.interval * (periodDays.get(rule.frequency) ?? 366) * periodsPerOccurrence * day;
  }
  return undefined;
}

/**
 * When a series' last occurrence ends at the latest, so a range query can leave out series that
 * ended long before it. Never too early: a bound, not the exact end.
 * @param event The event.
 * @returns Returns milliseconds since the epoch, or `undefined` for a series that never ends.
 */
export function seriesEndOf(event: CalendarEvent): number | undefined {
  const start: number | undefined = instantOf(event.start, false);
  const end: number | undefined = instantOf(event.end, true);
  if (start === undefined || end === undefined) {
    return undefined;
  }
  const length: number = Math.max(0, end - start) + day;
  const extras: ReadonlyArray<number> = (event.recurrenceDates ?? []).flatMap((text: string): ReadonlyArray<number> => {
    const instant: number | undefined = instantOf(text, true);
    return instant === undefined ? [] : [instant];
  });
  const fromRule: number | undefined = event.recurrence === undefined ? start : ruleEnd(event.recurrence, start);
  if (fromRule === undefined) {
    return undefined;
  }
  return Math.max(fromRule, ...extras) + length;
}
