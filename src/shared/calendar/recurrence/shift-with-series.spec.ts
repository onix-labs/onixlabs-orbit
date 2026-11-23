import { describe, expect, it } from 'vitest';

import { shiftWithSeries } from './shift-with-series';

describe('shiftWithSeries', (): void => {
  it('moves an occurrence by as much as its series moved in the day', (): void => {
    expect(
      shiftWithSeries(
        '2026-11-30T10:00:00.000Z',
        '2026-11-16T10:00:00.000Z',
        '2026-11-16T11:00:00.000Z',
        'Europe/London',
      ),
    ).toBe('2026-11-30T11:00:00.000Z');
  });

  it('moves an occurrence to the next day when the series moves from Monday to Tuesday', (): void => {
    expect(
      shiftWithSeries(
        '2026-11-30T10:00:00.000Z',
        '2026-11-16T10:00:00.000Z',
        '2026-11-17T10:00:00.000Z',
        'Europe/London',
      ),
    ).toBe('2026-12-01T10:00:00.000Z');
  });

  it('keeps the wall-clock time across the end of summer time', (): void => {
    // 10:00 in London is 09:00 UTC in October and 10:00 UTC in November.
    expect(
      shiftWithSeries(
        '2026-11-02T10:00:00.000Z',
        '2026-10-12T09:00:00.000Z',
        '2026-10-12T10:00:00.000Z',
        'Europe/London',
      ),
    ).toBe('2026-11-02T11:00:00.000Z');
  });

  it('keeps the wall-clock time when the series itself moves across a clock change', (): void => {
    // From Monday 19 October 10:00 BST to Monday 26 October 10:00 GMT: a week later on the wall.
    expect(
      shiftWithSeries(
        '2026-11-02T10:00:00.000Z',
        '2026-10-19T09:00:00.000Z',
        '2026-10-26T10:00:00.000Z',
        'Europe/London',
      ),
    ).toBe('2026-11-09T10:00:00.000Z');
  });

  it('moves the dates of an all-day series by whole days', (): void => {
    expect(shiftWithSeries('2026-12-07', '2026-11-23', '2026-11-25', 'Europe/London')).toBe('2026-12-09');
  });

  it('leaves a value it cannot read as it is', (): void => {
    expect(shiftWithSeries('soon', '2026-11-23T10:00:00.000Z', '2026-11-23T11:00:00.000Z', 'UTC')).toBe('soon');
  });
});
