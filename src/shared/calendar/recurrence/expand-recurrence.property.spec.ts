import { RRule, rrulestr } from 'rrule';
import { describe, expect, it } from 'vitest';

import type { RecurrenceRule } from '../models/recurrence-rule';
import type { CivilDateTime } from '../time/civil-date-time';
import { zonedParts } from '../time/zoned-parts';
import { expandRecurrence } from './expand-recurrence';
import { parseRecurrenceRule } from './parse-recurrence-rule';

/** A small, seeded generator (mulberry32), so a failing pattern can be found again by its seed. */
class Random {
  private state: number;

  public constructor(seed: number) {
    this.state = seed >>> 0;
  }

  public next(): number {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let value: number = this.state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4_294_967_296;
  }

  public integer(from: number, to: number): number {
    return from + Math.floor(this.next() * (to - from + 1));
  }

  public pick<TItem>(items: ReadonlyArray<TItem>): TItem {
    const item: TItem | undefined = items[this.integer(0, items.length - 1)];
    if (item === undefined) {
      throw new Error('Nothing to pick.');
    }
    return item;
  }

  public some<TItem>(items: ReadonlyArray<TItem>, most: number): ReadonlyArray<TItem> {
    const count: number = this.integer(1, most);
    return [...new Set<TItem>(Array.from({ length: count }, (): TItem => this.pick(items)))];
  }

  public chance(probability: number): boolean {
    return this.next() < probability;
  }
}

const days: ReadonlyArray<string> = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];
const zones: ReadonlyArray<string> = ['Europe/London', 'America/New_York', 'Australia/Sydney', 'UTC'];
const patterns: number = 400;
const occurrences: number = 25;

/** A random rule within the parts Orbit follows, written as RRULE text. */
function randomRule(random: Random): string {
  const frequency: string = random.pick(['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY']);
  const parts: Array<string> = [`FREQ=${frequency}`];
  if (random.chance(0.4)) {
    parts.push(`INTERVAL=${String(random.integer(2, 4))}`);
  }
  parts.push(`COUNT=${String(random.integer(1, occurrences))}`);
  if (random.chance(0.3)) {
    parts.push(`WKST=${random.pick(days)}`);
  }
  const ordinals: boolean = (frequency === 'MONTHLY' || frequency === 'YEARLY') && random.chance(0.4);
  switch (frequency) {
    case 'DAILY':
      if (random.chance(0.4)) {
        parts.push(`BYDAY=${random.some(days, 4).join(',')}`);
      }
      if (random.chance(0.2)) {
        parts.push(`BYMONTH=${random.some([1, 3, 6, 9, 12], 3).join(',')}`);
      }
      break;
    case 'WEEKLY':
      if (random.chance(0.7)) {
        parts.push(`BYDAY=${random.some(days, 4).join(',')}`);
      }
      if (random.chance(0.2)) {
        parts.push(`BYSETPOS=${String(random.pick([1, -1, 2]))}`);
      }
      break;
    case 'MONTHLY':
      if (random.chance(0.5)) {
        parts.push(`BYMONTHDAY=${random.some([1, 2, 15, 28, 29, 30, 31, -1, -2], 3).join(',')}`);
      } else if (random.chance(0.8)) {
        parts.push(
          `BYDAY=${random
            .some(days, 2)
            .map((day: string): string => (ordinals ? `${String(random.pick([1, 2, 3, 4, -1]))}${day}` : day))
            .join(',')}`,
        );
        if (!ordinals && random.chance(0.4)) {
          parts.push(`BYSETPOS=${String(random.pick([1, 2, -1]))}`);
        }
      }
      break;
    case 'YEARLY': {
      const kind: number = random.integer(0, 4);
      if (kind === 0) {
        // dateutil differs from RFC 5545 (and ISO 8601) at a year's ends: it misplaces the days of
        // week 52, 53 or 1 that fall in the next or previous year, more so with an interval or
        // weeks not starting on Monday. Those weeks are checked against worked examples instead
        // (rfc-5545-examples.spec.ts); here the weeks keep to the middle of the year, and BYDAY is
        // always given (without it dateutil takes the whole week; Orbit, like libical, the series'
        // own weekday).
        for (const name of ['INTERVAL', 'WKST']) {
          const index: number = parts.findIndex((part: string): boolean => part.startsWith(name));
          if (index >= 0) {
            parts.splice(index, 1);
          }
        }
        parts.push(`BYWEEKNO=${random.some([2, 10, 20, 33, 50, -3, -10], 2).join(',')}`);
        parts.push(`BYDAY=${random.some(days, 3).join(',')}`);
      } else if (kind === 1) {
        parts.push(`BYYEARDAY=${random.some([1, 2, 60, 100, 200, 365, 366, -1, -100], 3).join(',')}`);
      } else if (kind === 2) {
        const months: ReadonlyArray<number> = random.some([1, 2, 6, 11, 12], 2);
        parts.push(`BYMONTH=${months.join(',')}`);
        if (random.chance(0.6)) {
          // 30 February never comes; a rule asking only for it would be searched for ever.
          const monthDays: ReadonlyArray<number> = months.includes(2) ? [1, 13, 28, -1] : [1, 13, 29, 31, -1];
          parts.push(`BYMONTHDAY=${random.some(monthDays, 2).join(',')}`);
        }
      } else if (kind === 3) {
        parts.push(`BYMONTH=${random.some([3, 7, 10], 2).join(',')}`);
        parts.push(
          `BYDAY=${random
            .some(days, 2)
            .map((day: string): string => (ordinals ? `${String(random.pick([1, 2, -1]))}${day}` : day))
            .join(',')}`,
        );
      }
      break;
    }
  }
  return parts.join(';');
}

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

function wallText(time: CivilDateTime): string {
  return `${String(time.year)}-${pad(time.month)}-${pad(time.day)}T${pad(time.hour)}:${pad(time.minute)}`;
}

function civilOf(date: Date): CivilDateTime {
  return {
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate(),
    hour: date.getUTCHours(),
    minute: date.getUTCMinutes(),
    second: 0,
  };
}

/**
 * The rule as rrule (a port of Python's dateutil) reads it, from a floating DTSTART: its dates are
 * wall-clock times carried in a `Date`'s UTC fields.
 */
function reference(text: string, first: CivilDateTime): RRule {
  const start: string = `${String(first.year)}${pad(first.month)}${pad(first.day)}T${pad(first.hour)}${pad(first.minute)}00`;
  const rule: unknown = rrulestr(`DTSTART:${start}\nRRULE:${text}`);
  if (!(rule instanceof RRule)) {
    throw new Error(`rrule could not read ${text}.`);
  }
  return rule;
}

function referenceStarts(text: string, first: CivilDateTime): ReadonlyArray<string> {
  return reference(text, first)
    .all()
    .map((date: Date): string => wallText(civilOf(date)));
}

function firstOf(text: string, seed: CivilDateTime): CivilDateTime | undefined {
  const [next] = reference(text.replace(/COUNT=\d+/, 'COUNT=1'), seed).all();
  return next === undefined ? undefined : civilOf(next);
}

function orbitStarts(text: string, first: CivilDateTime, timeZone: string): ReadonlyArray<string> {
  const rule: RecurrenceRule | undefined = parseRecurrenceRule(text, false, timeZone);
  if (rule === undefined) {
    throw new Error(`Orbit could not read ${text}.`);
  }
  expect(rule.original).toBeUndefined();
  return expandRecurrence({
    rule,
    firstStart: first,
    isAllDay: false,
    timeZone,
    exceptionDates: [],
    windowStart: Date.UTC(first.year - 1, 0, 1),
    windowEnd: Date.UTC(first.year + 1000, 0, 1),
    length: 3_600_000,
    viewTimeZone: timeZone,
  }).map((start: string): string => wallText(zonedParts(Date.parse(start), timeZone)));
}

describe('expandRecurrence against a reference implementation', (): void => {
  it(`gives the same dates as dateutil's rrule for ${String(patterns)} random rules`, (): void => {
    const random: Random = new Random(20_261_122);
    let compared: number = 0;
    for (let index: number = 0; index < patterns; index++) {
      const text: string = randomRule(random);
      // Daytime starts, so no start falls in a clock change's missing or doubled hour.
      const seed: CivilDateTime = {
        year: random.integer(2020, 2030),
        month: random.integer(1, 12),
        day: random.integer(1, 28),
        hour: random.integer(8, 20),
        minute: random.pick([0, 15, 30, 45]),
        second: 0,
      };
      const zone: string = random.pick(zones);
      // RFC 5545 leaves a DTSTART the rule doesn't produce undefined, so the series starts on the
      // rule's own first date.
      const first: CivilDateTime | undefined = firstOf(text, seed);
      const expected: ReadonlyArray<string> = first === undefined ? [] : referenceStarts(text, first);
      if (first === undefined || expected[0] !== wallText(first)) {
        continue;
      }
      compared++;
      expect(orbitStarts(text, first, zone), `${text} from ${wallText(first)} in ${zone}`).toEqual(expected);
    }
    // Most patterns are compared, not skipped.
    expect(compared).toBeGreaterThan(patterns * 0.8);
  }, 60_000);

  it('gives the same dates in a window years after the start as from the start', (): void => {
    const random: Random = new Random(20_261_212);
    const day: number = 86_400_000;
    for (let index: number = 0; index < patterns; index++) {
      // Without a COUNT, an expansion skips the periods before its window.
      const text: string = randomRule(random).replace(/;?COUNT=\d+/, '');
      const zone: string = random.pick(zones);
      const first: CivilDateTime = {
        year: random.integer(2000, 2020),
        month: random.integer(1, 12),
        day: random.integer(1, 28),
        hour: random.integer(8, 20),
        minute: 0,
        second: 0,
      };
      const rule: RecurrenceRule | undefined = parseRecurrenceRule(text, false, zone);
      if (rule === undefined) {
        continue;
      }
      const length: number = random.pick([3_600_000, 3 * day + 3_600_000]);
      const windowStart: number = Date.UTC(first.year, first.month - 1, first.day) + random.integer(0, 20 * 366) * day;
      const windowEnd: number = windowStart + random.integer(1, 400) * day;
      const expand: (from: number) => ReadonlyArray<string> = (from: number): ReadonlyArray<string> =>
        expandRecurrence({
          rule,
          firstStart: first,
          isAllDay: false,
          timeZone: zone,
          exceptionDates: [],
          windowStart: from,
          windowEnd,
          length,
          viewTimeZone: zone,
        });
      const fromTheStart: ReadonlyArray<string> = expand(Date.UTC(first.year - 1, 0, 1)).filter(
        (start: string): boolean => Date.parse(start) + length > windowStart,
      );

      expect(expand(windowStart), `${text} from ${wallText(first)} in ${zone}`).toEqual(fromTheStart);
    }
  }, 60_000);
});
