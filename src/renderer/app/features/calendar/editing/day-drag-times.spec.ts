import { describe, expect, it } from 'vitest';

import { sampleOccurrence } from '../../../../../testing/sample-occurrence';
import { DayDragKind } from './day-drag-kind';
import type { DayDragState } from './day-drag-state';
import { dayDragTimes } from './day-drag-times';
import type { EventTimes } from './event-times';

function drag(kind: DayDragKind, days: number, overrides: Partial<DayDragState> = {}): DayDragState {
  return {
    kind,
    pointerId: 1,
    occurrence: sampleOccurrence({ isAllDay: true, start: '2026-12-07', end: '2026-12-10' }),
    originIndex: 3,
    index: 3 + days,
    hasMoved: days !== 0,
    isCopy: false,
    ...overrides,
  };
}

describe('dayDragTimes', (): void => {
  it('moves an all-day event by whole days', (): void => {
    expect(dayDragTimes(drag(DayDragKind.Move, 2), 'UTC')).toEqual({
      start: '2026-12-09',
      end: '2026-12-12',
      isAllDay: true,
    });
  });

  it('stretches an all-day event’s last day, never before its first', (): void => {
    expect(dayDragTimes(drag(DayDragKind.StretchEnd, 1), 'UTC').end).toBe('2026-12-11');
    expect(dayDragTimes(drag(DayDragKind.StretchEnd, -5), 'UTC').end).toBe('2026-12-08');
  });

  it('stretches an all-day event’s first day, never after its last', (): void => {
    expect(dayDragTimes(drag(DayDragKind.StretchStart, -1), 'UTC').start).toBe('2026-12-06');
    expect(dayDragTimes(drag(DayDragKind.StretchStart, 6), 'UTC').start).toBe('2026-12-09');
  });

  it('moves a timed event to another day at the same time on the wall clock, across a change of the clocks', (): void => {
    const times: EventTimes = dayDragTimes(
      drag(DayDragKind.Move, 1, {
        occurrence: sampleOccurrence({ start: '2026-03-28T09:00:00.000Z', end: '2026-03-28T10:00:00.000Z' }),
      }),
      'Europe/London',
    );

    expect(times).toEqual({ start: '2026-03-29T08:00:00.000Z', end: '2026-03-29T09:00:00.000Z', isAllDay: false });
  });
});
