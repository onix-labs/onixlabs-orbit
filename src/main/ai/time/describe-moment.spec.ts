import { describe, expect, it } from 'vitest';

import { describeMoment } from './describe-moment';

describe('describeMoment', (): void => {
  it('writes the weekday, the date, the time and the zone', (): void => {
    expect(describeMoment(new Date('2026-11-20T09:05:00Z'), 'UTC')).toBe(
      'Friday 20 November 2026 (2026-11-20), 09:05, UTC (UTC+00:00)',
    );
  });

  it('uses the date in the user’s zone, not in UTC', (): void => {
    expect(describeMoment(new Date('2026-11-20T12:00:00Z'), 'Pacific/Auckland')).toBe(
      'Saturday 21 November 2026 (2026-11-21), 01:00, Pacific/Auckland (UTC+13:00)',
    );
    expect(describeMoment(new Date('2026-07-01T23:30:00Z'), 'Asia/Kolkata')).toBe(
      'Thursday 2 July 2026 (2026-07-02), 05:00, Asia/Kolkata (UTC+05:30)',
    );
  });
});
