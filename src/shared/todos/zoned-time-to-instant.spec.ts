import { describe, expect, it } from 'vitest';

import { zonedTimeToInstant } from './zoned-time-to-instant';

describe('zonedTimeToInstant', (): void => {
  it('finds the instant in a zone, in summer and winter', (): void => {
    expect(zonedTimeToInstant('2026-07-01', '09:00', 'Europe/London').toISOString()).toBe('2026-07-01T08:00:00.000Z');
    expect(zonedTimeToInstant('2026-12-01', '09:00', 'Europe/London').toISOString()).toBe('2026-12-01T09:00:00.000Z');
    expect(zonedTimeToInstant('2026-12-01', '09:00', 'America/New_York').toISOString()).toBe(
      '2026-12-01T14:00:00.000Z',
    );
  });

  it('takes an unknown zone as the computer’s own', (): void => {
    expect(zonedTimeToInstant('2026-12-01', '09:00', 'Not/AZone').getTime()).toBe(
      new Date(2026, 11, 1, 9, 0).getTime(),
    );
  });
});
