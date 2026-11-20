import { describe, expect, it } from 'vitest';

import { nextOccurrence } from './next-occurrence';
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
});
