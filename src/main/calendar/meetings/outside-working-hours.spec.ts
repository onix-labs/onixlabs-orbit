import { Weekday } from '@shared/calendar/time/weekday';
import { describe, expect, it } from 'vitest';

import type { BusyInterval } from '../free-time/busy-interval';
import { outsideWorkingHours } from './outside-working-hours';

function iso(span: BusyInterval): readonly [string, string] {
  return [new Date(span.start).toISOString(), new Date(span.end).toISOString()];
}

describe('outsideWorkingHours', (): void => {
  it('marks the hours before and after work on someone’s own clock', (): void => {
    const spans: ReadonlyArray<BusyInterval> = outsideWorkingHours(
      { days: [Weekday.Tuesday], start: 9 * 60, end: 17 * 60, timeZone: 'America/New_York' },
      Date.parse('2026-11-24T00:00:00Z'),
      Date.parse('2026-11-25T00:00:00Z'),
    );

    expect(spans.map(iso)).toContainEqual(['2026-11-24T05:00:00.000Z', '2026-11-24T14:00:00.000Z']);
    expect(spans.map(iso)).toContainEqual(['2026-11-24T22:00:00.000Z', '2026-11-25T05:00:00.000Z']);
  });

  it('marks a day they don’t work as a whole', (): void => {
    const spans: ReadonlyArray<BusyInterval> = outsideWorkingHours(
      { days: [Weekday.Monday], start: 9 * 60, end: 17 * 60, timeZone: 'UTC' },
      Date.parse('2026-11-24T00:00:00Z'),
      Date.parse('2026-11-25T00:00:00Z'),
    );

    expect(spans.map(iso)).toContainEqual(['2026-11-24T00:00:00.000Z', '2026-11-25T00:00:00.000Z']);
  });
});
