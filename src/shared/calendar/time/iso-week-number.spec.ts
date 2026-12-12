import { describe, expect, it } from 'vitest';

import { isoWeekNumber } from './iso-week-number';

describe('isoWeekNumber', (): void => {
  it('numbers an ordinary week', (): void => {
    expect(isoWeekNumber({ year: 2026, month: 11, day: 20 })).toBe(47);
  });

  it('puts late December in week 1 when the next year has the Thursday', (): void => {
    expect(isoWeekNumber({ year: 2025, month: 12, day: 29 })).toBe(1);
    expect(isoWeekNumber({ year: 2026, month: 1, day: 1 })).toBe(1);
  });

  it('puts early January in the last week of the year before', (): void => {
    expect(isoWeekNumber({ year: 2021, month: 1, day: 3 })).toBe(53);
    expect(isoWeekNumber({ year: 2027, month: 1, day: 1 })).toBe(53);
    expect(isoWeekNumber({ year: 2027, month: 1, day: 4 })).toBe(1);
  });

  it('keeps a whole Monday-to-Sunday week together', (): void => {
    expect(isoWeekNumber({ year: 2026, month: 11, day: 16 })).toBe(47);
    expect(isoWeekNumber({ year: 2026, month: 11, day: 22 })).toBe(47);
    expect(isoWeekNumber({ year: 2026, month: 11, day: 23 })).toBe(48);
  });
});
