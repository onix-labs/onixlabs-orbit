import type { CalendarEvent } from '../models/calendar-event';
import { RecurrenceFrequency } from '../models/recurrence-frequency';
import type { RecurrenceRule } from '../models/recurrence-rule';
import { Weekday } from '../time/weekday';
import { dayNumber } from '../time/day-number';
import type { CivilDate } from '../time/civil-date';
import type { CivilDateTime } from '../time/civil-date-time';
import { parseCivilDate } from '../time/parse-civil-date';
import { parseInstant } from '../time/parse-instant';
import { zonedParts } from '../time/zoned-parts';
import { eventTimeRange } from './event-time-range';
import { expandRecurrence } from './expand-recurrence';
import type { ExpandedOccurrence } from './expanded-occurrence';

function key(event: CalendarEvent): string {
  return `${event.calendarId}\u0000${event.uid}`;
}

function sameStart(left: string, right: string): boolean {
  const leftInstant: number | undefined = parseInstant(left);
  const rightInstant: number | undefined = parseInstant(right);
  return leftInstant !== undefined && rightInstant !== undefined ? leftInstant === rightInstant : left === right;
}

function overlaps(event: CalendarEvent, windowStart: number, windowEnd: number, viewTimeZone: string): boolean {
  return eventTimeRange(event.start, viewTimeZone) < windowEnd && eventTimeRange(event.end, viewTimeZone) > windowStart;
}

/** A series with extra dates but no rule repeats only on those dates and its first start. */
const onlyFirst: RecurrenceRule = {
  frequency: RecurrenceFrequency.Daily,
  interval: 1,
  count: 1,
  byDay: [],
  byMonthDay: [],
  byMonth: [],
  bySetPosition: [],
  weekStart: Weekday.Monday,
};

function isSeries(event: CalendarEvent): boolean {
  return event.recurrence !== undefined || (event.recurrenceDates ?? []).length > 0;
}

function expandSeries(
  master: CalendarEvent,
  overrides: ReadonlyArray<CalendarEvent>,
  windowStart: number,
  windowEnd: number,
  viewTimeZone: string,
): ReadonlyArray<ExpandedOccurrence> {
  const rule: RecurrenceRule = master.recurrence ?? onlyFirst;
  let firstStart: CivilDateTime;
  let length: number;
  if (master.isAllDay) {
    const startDate: CivilDate | undefined = parseCivilDate(master.start);
    const endDate: CivilDate | undefined = parseCivilDate(master.end);
    if (startDate === undefined || endDate === undefined) {
      return [];
    }
    firstStart = { ...startDate, hour: 0, minute: 0, second: 0 };
    length = Math.max(1, dayNumber(endDate) - dayNumber(startDate));
  } else {
    const start: number | undefined = parseInstant(master.start);
    const end: number | undefined = parseInstant(master.end);
    if (start === undefined || end === undefined) {
      return [];
    }
    firstStart = zonedParts(start, master.timeZone);
    length = Math.max(0, end - start);
  }
  // An occurrence moved into the window from outside it is found through its override, so the
  // series itself only needs the window.
  const starts: ReadonlyArray<string> = expandRecurrence({
    rule,
    firstStart,
    isAllDay: master.isAllDay,
    timeZone: master.timeZone,
    exceptionDates: master.exceptionDates,
    recurrenceDates: master.recurrenceDates,
    windowStart,
    windowEnd,
    length,
    viewTimeZone,
  });
  const result: Array<ExpandedOccurrence> = [];
  for (const start of starts) {
    if (overrides.some((override: CalendarEvent): boolean => sameStart(override.recurrenceId ?? '', start))) {
      continue;
    }
    let end: string;
    if (master.isAllDay) {
      const date: CivilDate | undefined = parseCivilDate(start);
      const endDay: number = date === undefined ? 0 : dayNumber(date) + length;
      end = new Date(endDay * 86_400_000).toISOString().slice(0, 10);
    } else {
      end = new Date(Date.parse(start) + length).toISOString();
    }
    result.push({ event: master, start, end, occurrenceStart: start });
  }
  return result;
}

/**
 * Every occurrence of a set of events that falls in a window: single events as they are, series
 * expanded by their rules, less their EXDATEs, with changed occurrences (RECURRENCE-ID) in place of
 * the ones they replace.
 * @param events The events: masters, overrides and single events, from any calendars.
 * @param windowStart The window's start, in milliseconds since the epoch.
 * @param windowEnd The window's end (exclusive).
 * @param viewTimeZone The viewer's zone, which places all-day events.
 * @returns Returns the occurrences, earliest first.
 */
export function expandEvents(
  events: ReadonlyArray<CalendarEvent>,
  windowStart: number,
  windowEnd: number,
  viewTimeZone: string,
): ReadonlyArray<ExpandedOccurrence> {
  const overridesBySeries: Map<string, Array<CalendarEvent>> = new Map<string, Array<CalendarEvent>>();
  const masters: Set<string> = new Set<string>();
  for (const event of events) {
    if (event.recurrenceId !== undefined) {
      const list: Array<CalendarEvent> = overridesBySeries.get(key(event)) ?? [];
      list.push(event);
      overridesBySeries.set(key(event), list);
    } else if (isSeries(event)) {
      masters.add(key(event));
    }
  }
  const result: Array<ExpandedOccurrence> = [];
  for (const event of events) {
    if (event.recurrenceId !== undefined) {
      if (overlaps(event, windowStart, windowEnd, viewTimeZone)) {
        result.push({ event, start: event.start, end: event.end, occurrenceStart: event.recurrenceId });
      }
    } else if (isSeries(event)) {
      result.push(
        ...expandSeries(event, overridesBySeries.get(key(event)) ?? [], windowStart, windowEnd, viewTimeZone),
      );
    } else if (overlaps(event, windowStart, windowEnd, viewTimeZone)) {
      result.push({ event, start: event.start, end: event.end });
    }
  }
  return result.sort(
    (left: ExpandedOccurrence, right: ExpandedOccurrence): number =>
      eventTimeRange(left.start, viewTimeZone) - eventTimeRange(right.start, viewTimeZone) ||
      left.event.title.localeCompare(right.event.title),
  );
}
