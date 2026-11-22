import { describe, expect, it } from 'vitest';

import { RecurrenceFrequency } from '../models/recurrence-frequency';
import type { RecurrenceRule } from '../models/recurrence-rule';
import { Weekday } from '../time/weekday';
import { expandRecurrence } from './expand-recurrence';
import { formatRecurrenceRule } from './format-recurrence-rule';
import { parseRecurrenceRule } from './parse-recurrence-rule';

function rule(text: string, isAllDay: boolean = false): RecurrenceRule {
  const parsed: RecurrenceRule | undefined = parseRecurrenceRule(text, isAllDay, 'Europe/London');
  if (parsed === undefined) {
    throw new Error(`Could not read ${text}.`);
  }
  return parsed;
}

function expand(
  text: string,
  first: string,
  windowStart: string,
  windowEnd: string,
  exceptionDates: ReadonlyArray<string> = [],
): ReadonlyArray<string> {
  const [date = '', time = '09:00'] = first.split(' ');
  const [year = 0, month = 0, day = 0] = date.split('-').map(Number);
  const [hour = 0, minute = 0] = time.split(':').map(Number);
  return expandRecurrence({
    rule: rule(text),
    firstStart: { year, month, day, hour, minute, second: 0 },
    isAllDay: false,
    timeZone: 'Europe/London',
    exceptionDates,
    windowStart: Date.parse(windowStart),
    windowEnd: Date.parse(windowEnd),
    length: 30 * 60_000,
    viewTimeZone: 'Europe/London',
  });
}

describe('recurrence rules', (): void => {
  it('reads and writes the common parts', (): void => {
    const text: string = 'FREQ=MONTHLY;INTERVAL=2;COUNT=10;BYDAY=-1FR';
    expect(rule(text)).toEqual({
      frequency: RecurrenceFrequency.Monthly,
      interval: 2,
      count: 10,
      until: undefined,
      byDay: [{ weekday: Weekday.Friday, ordinal: -1 }],
      byMonthDay: [],
      byMonth: [],
      bySetPosition: [],
      weekStart: Weekday.Monday,
    });
    expect(formatRecurrenceRule(rule(text))).toBe(text);
    expect(formatRecurrenceRule(rule('FREQ=DAILY;UNTIL=20261231', true))).toBe('FREQ=DAILY;UNTIL=20261231');
  });

  it('refuses a rule with no frequency it knows', (): void => {
    expect(parseRecurrenceRule('FREQ=FORTNIGHTLY', false, 'UTC')).toBeUndefined();
  });

  it('keeps a rule it only partly follows as written, so it can be marked and written back', (): void => {
    expect(parseRecurrenceRule('FREQ=HOURLY;INTERVAL=4', false, 'UTC')).toMatchObject({
      frequency: RecurrenceFrequency.Daily,
      original: 'FREQ=HOURLY;INTERVAL=4',
    });
    expect(rule('FREQ=DAILY;BYHOUR=9,17').original).toBe('FREQ=DAILY;BYHOUR=9,17');
    expect(formatRecurrenceRule(rule('FREQ=DAILY;BYHOUR=9,17'))).toBe('FREQ=DAILY;BYHOUR=9,17');
    expect(rule('FREQ=MONTHLY;BYWEEKNO=3').original).toBe('FREQ=MONTHLY;BYWEEKNO=3');
    expect(rule('FREQ=YEARLY;BYWEEKNO=20;BYDAY=MO').original).toBeUndefined();
  });
});

describe('expandRecurrence', (): void => {
  it('keeps a weekly meeting at 09:00 on the wall clock across daylight saving', (): void => {
    expect(expand('FREQ=WEEKLY', '2026-10-19 09:00', '2026-10-01T00:00:00Z', '2026-11-03T00:00:00Z')).toEqual([
      '2026-10-19T08:00:00.000Z',
      '2026-10-26T09:00:00.000Z',
      '2026-11-02T09:00:00.000Z',
    ]);
  });

  it('repeats every other week on chosen days, stopping at COUNT', (): void => {
    expect(
      expand(
        'FREQ=WEEKLY;INTERVAL=2;BYDAY=TU,TH;COUNT=5',
        '2026-11-03 10:00',
        '2026-11-01T00:00:00Z',
        '2027-01-01T00:00:00Z',
      ),
    ).toEqual([
      '2026-11-03T10:00:00.000Z',
      '2026-11-05T10:00:00.000Z',
      '2026-11-17T10:00:00.000Z',
      '2026-11-19T10:00:00.000Z',
      '2026-12-01T10:00:00.000Z',
    ]);
  });

  it('counts occurrences before the window and those removed by EXDATE', (): void => {
    expect(
      expand('FREQ=DAILY;COUNT=5', '2026-11-01 09:00', '2026-11-03T00:00:00Z', '2026-12-01T00:00:00Z', [
        '2026-11-04T09:00:00.000Z',
      ]),
    ).toEqual(['2026-11-03T09:00:00.000Z', '2026-11-05T09:00:00.000Z']);
  });

  it('stops at UNTIL', (): void => {
    expect(
      expand(
        'FREQ=DAILY;INTERVAL=3;UNTIL=20261107T090000Z',
        '2026-11-01 09:00',
        '2026-11-01T00:00:00Z',
        '2026-12-01T00:00:00Z',
      ),
    ).toEqual(['2026-11-01T09:00:00.000Z', '2026-11-04T09:00:00.000Z', '2026-11-07T09:00:00.000Z']);
  });

  it('finds the last Friday and the 31st of each month', (): void => {
    expect(
      expand('FREQ=MONTHLY;BYDAY=-1FR;COUNT=3', '2026-11-27 16:00', '2026-11-01T00:00:00Z', '2027-06-01T00:00:00Z'),
    ).toEqual(['2026-11-27T16:00:00.000Z', '2026-12-25T16:00:00.000Z', '2027-01-29T16:00:00.000Z']);
    expect(
      expand('FREQ=MONTHLY;BYMONTHDAY=31;COUNT=3', '2026-10-31 12:00', '2026-10-01T00:00:00Z', '2027-06-01T00:00:00Z'),
    ).toEqual(['2026-10-31T12:00:00.000Z', '2026-12-31T12:00:00.000Z', '2027-01-31T12:00:00.000Z']);
  });

  it('finds the last working day of each month with BYSETPOS', (): void => {
    expect(
      expand(
        'FREQ=MONTHLY;BYDAY=MO,TU,WE,TH,FR;BYSETPOS=-1;COUNT=2',
        '2026-10-30 17:00',
        '2026-10-01T00:00:00Z',
        '2027-01-01T00:00:00Z',
      ),
    ).toEqual(['2026-10-30T17:00:00.000Z', '2026-11-30T17:00:00.000Z']);
  });

  it('repeats yearly, skipping years without 29 February', (): void => {
    expect(expand('FREQ=YEARLY;COUNT=2', '2028-02-29 09:00', '2028-01-01T00:00:00Z', '2040-01-01T00:00:00Z')).toEqual([
      '2028-02-29T09:00:00.000Z',
      '2032-02-29T09:00:00.000Z',
    ]);
    expect(
      expand(
        'FREQ=YEARLY;BYMONTH=11;BYDAY=4TH;COUNT=2',
        '2026-11-26 12:00',
        '2026-01-01T00:00:00Z',
        '2030-01-01T00:00:00Z',
      ),
    ).toEqual(['2026-11-26T12:00:00.000Z', '2027-11-25T12:00:00.000Z']);
  });

  it('only produces occurrences that touch the window', (): void => {
    expect(expand('FREQ=DAILY', '2020-01-01 09:00', '2026-11-20T00:00:00Z', '2026-11-22T00:00:00Z')).toEqual([
      '2026-11-20T09:00:00.000Z',
      '2026-11-21T09:00:00.000Z',
    ]);
  });
});
