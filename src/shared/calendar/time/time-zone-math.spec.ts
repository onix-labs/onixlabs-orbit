import { describe, expect, it } from 'vitest';

import { addDays } from './add-days';
import { addMonths } from './add-months';
import { civilDateOf } from './civil-date-of';
import { formatCivilDate } from './format-civil-date';
import { instantFromZoned } from './instant-from-zoned';
import { isTimeZone } from './is-time-zone';
import { parseCivilDate } from './parse-civil-date';
import { startOfDay } from './start-of-day';
import { startOfWeek } from './start-of-week';
import { Weekday } from './weekday';
import { weekdayOf } from './weekday-of';
import { zoneOffset } from './zone-offset';
import { zonedParts } from './zoned-parts';

const hour: number = 3_600_000;

describe('time zone math', (): void => {
  it('reads the wall clock in a zone', (): void => {
    expect(zonedParts(Date.UTC(2026, 6, 1, 12, 0, 0), 'Europe/London')).toEqual({
      year: 2026,
      month: 7,
      day: 1,
      hour: 13,
      minute: 0,
      second: 0,
    });
    expect(zoneOffset(Date.UTC(2026, 0, 1), 'America/New_York')).toBe(-5 * hour);
  });

  it('turns a wall-clock time into the right instant either side of daylight saving', (): void => {
    const winter: number = instantFromZoned(
      { year: 2026, month: 3, day: 28, hour: 9, minute: 0, second: 0 },
      'Europe/London',
    );
    const summer: number = instantFromZoned(
      { year: 2026, month: 3, day: 30, hour: 9, minute: 0, second: 0 },
      'Europe/London',
    );
    expect(new Date(winter).toISOString()).toBe('2026-03-28T09:00:00.000Z');
    expect(new Date(summer).toISOString()).toBe('2026-03-30T08:00:00.000Z');
  });

  it('moves a time that never happens forward by the gap', (): void => {
    const skipped: number = instantFromZoned(
      { year: 2026, month: 3, day: 29, hour: 1, minute: 30, second: 0 },
      'Europe/London',
    );
    expect(new Date(skipped).toISOString()).toBe('2026-03-29T01:30:00.000Z');
    expect(zonedParts(skipped, 'Europe/London').hour).toBe(2);
  });

  it('chooses the first of a time that happens twice', (): void => {
    const twice: number = instantFromZoned(
      { year: 2026, month: 10, day: 25, hour: 1, minute: 30, second: 0 },
      'Europe/London',
    );
    expect(new Date(twice).toISOString()).toBe('2026-10-25T00:30:00.000Z');
  });

  it('knows a day is 23 hours long when the clocks go forward', (): void => {
    const start: number = startOfDay({ year: 2026, month: 3, day: 29 }, 'Europe/London');
    const next: number = startOfDay({ year: 2026, month: 3, day: 30 }, 'Europe/London');
    expect(next - start).toBe(23 * hour);
  });

  it('finds the date in a zone', (): void => {
    expect(civilDateOf(Date.UTC(2026, 10, 20, 23, 30), 'Asia/Tokyo')).toEqual({ year: 2026, month: 11, day: 21 });
  });

  it('does calendar arithmetic on dates', (): void => {
    expect(addDays({ year: 2026, month: 12, day: 31 }, 1)).toEqual({ year: 2027, month: 1, day: 1 });
    expect(addMonths({ year: 2026, month: 1, day: 31 }, 1)).toEqual({ year: 2026, month: 2, day: 28 });
    expect(addMonths({ year: 2026, month: 1, day: 15 }, -2)).toEqual({ year: 2025, month: 11, day: 15 });
    expect(weekdayOf({ year: 2026, month: 11, day: 20 })).toBe(Weekday.Friday);
    expect(startOfWeek({ year: 2026, month: 11, day: 20 }, Weekday.Monday)).toEqual({ year: 2026, month: 11, day: 16 });
    expect(startOfWeek({ year: 2026, month: 11, day: 20 }, Weekday.Sunday)).toEqual({ year: 2026, month: 11, day: 15 });
  });

  it('reads and writes dates', (): void => {
    expect(parseCivilDate('20261120')).toEqual({ year: 2026, month: 11, day: 20 });
    expect(parseCivilDate('2026-02-30')).toBeUndefined();
    expect(formatCivilDate({ year: 2026, month: 3, day: 4 })).toBe('2026-03-04');
  });

  it('recognises time zones', (): void => {
    expect(isTimeZone('Europe/London')).toBe(true);
    expect(isTimeZone('Mars/Olympus')).toBe(false);
    expect(isTimeZone('')).toBe(false);
  });
});
