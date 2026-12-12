import { describe, expect, it } from 'vitest';

import { describeRepeat } from './describe-repeat';
import { formatRepeatCode } from './format-repeat-code';
import { isAfterRepeatEnd } from './is-after-repeat-end';
import { nextOccurrence } from './next-occurrence';
import { parseRepeatCode } from './parse-repeat-code';
import { RepeatFrequency } from './repeat-frequency';
import type { RepeatRule } from './repeat-rule';
import { Weekday } from './weekday';

describe('nextOccurrence', (): void => {
  it('repeats daily and keeps the time and zone', (): void => {
    expect(
      nextOccurrence(
        { date: '2026-11-30', time: '08:00', timeZone: 'Europe/London' },
        { frequency: RepeatFrequency.Daily, interval: 3, weekdays: [] },
      ),
    ).toEqual({ date: '2026-12-03', time: '08:00', timeZone: 'Europe/London' });
  });

  it('repeats weekly on the same weekday, or on the chosen weekdays', (): void => {
    const weekly: RepeatRule = {
      frequency: RepeatFrequency.Weekly,
      interval: 1,
      weekdays: [],
    };
    expect(nextOccurrence({ date: '2026-11-20' }, weekly).date).toBe('2026-11-27');
    // Monday 23 November → Thursday 26, then Monday 30.
    const twice: RepeatRule = { ...weekly, weekdays: [Weekday.Monday, Weekday.Thursday] };
    expect(nextOccurrence({ date: '2026-11-23' }, twice).date).toBe('2026-11-26');
    expect(nextOccurrence({ date: '2026-11-26' }, twice).date).toBe('2026-11-30');
  });

  it('skips weeks for every other week', (): void => {
    // Thursday 26 November, every two weeks on Monday and Thursday → Monday 7 December.
    expect(
      nextOccurrence(
        { date: '2026-11-26' },
        { frequency: RepeatFrequency.Weekly, interval: 2, weekdays: [Weekday.Monday, Weekday.Thursday] },
      ).date,
    ).toBe('2026-12-07');
  });

  it('clamps monthly and yearly repeats to the end of short months', (): void => {
    expect(
      nextOccurrence({ date: '2026-01-31' }, { frequency: RepeatFrequency.Monthly, interval: 1, weekdays: [] }).date,
    ).toBe('2026-02-28');
    expect(
      nextOccurrence({ date: '2028-02-29' }, { frequency: RepeatFrequency.Yearly, interval: 1, weekdays: [] }).date,
    ).toBe('2029-02-28');
  });

  it('repeats on a weekday at its place in the month: the first Monday, the last Friday', (): void => {
    const firstMonday: RepeatRule = { frequency: RepeatFrequency.Monthly, interval: 1, weekdays: [], weekOfMonth: 1 };
    // Monday 7 December 2026 → Monday 4 January 2027.
    expect(nextOccurrence({ date: '2026-12-07' }, firstMonday).date).toBe('2027-01-04');
    const lastFriday: RepeatRule = { frequency: RepeatFrequency.Monthly, interval: 2, weekdays: [], weekOfMonth: -1 };
    // Friday 27 November 2026 → the last Friday of January 2027, the 29th.
    expect(nextOccurrence({ date: '2026-11-27' }, lastFriday).date).toBe('2027-01-29');
    const yearly: RepeatRule = { frequency: RepeatFrequency.Yearly, interval: 1, weekdays: [], weekOfMonth: 4 };
    // Thursday 26 November 2026, the fourth Thursday → 25 November 2027.
    expect(nextOccurrence({ date: '2026-11-26' }, yearly).date).toBe('2027-11-25');
  });

  it('knows when a repeat has ended', (): void => {
    const rule: RepeatRule = { frequency: RepeatFrequency.Daily, interval: 1, weekdays: [], until: '2026-12-01' };
    expect(isAfterRepeatEnd(rule, '2026-12-01')).toBe(false);
    expect(isAfterRepeatEnd(rule, '2026-12-02')).toBe(true);
    expect(isAfterRepeatEnd({ ...rule, until: undefined }, '2099-01-01')).toBe(false);
  });

  it('writes and reads month patterns and end days in repeat codes, and says them in words', (): void => {
    const rule: RepeatRule = {
      frequency: RepeatFrequency.Monthly,
      interval: 1,
      weekdays: [],
      weekOfMonth: -1,
      until: '2027-03-01',
    };
    expect(formatRepeatCode(rule)).toBe('monthly:1;week=-1;until=2027-03-01');
    expect(parseRepeatCode(formatRepeatCode(rule))).toEqual(rule);
    expect(parseRepeatCode('weekly:2:monday')).toEqual({
      frequency: RepeatFrequency.Weekly,
      interval: 2,
      weekdays: [Weekday.Monday],
    });
    expect(describeRepeat(rule, '2026-11-27')).toBe('Every month on the last Friday, until 2027-03-01');
  });
});
