import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';
import { isCalendarEventId } from '@shared/calendar/models/is-calendar-event-id';
import { addDays } from '@shared/calendar/time/add-days';
import type { CivilDate } from '@shared/calendar/time/civil-date';
import { describe, expect, it } from 'vitest';

import { sampleOccurrence } from '../../../../../testing/sample-occurrence';
import { layoutBars } from './layout-bars';
import type { PlacedBar } from './placed-bar';

const monday: CivilDate = { year: 2026, month: 12, day: 7 };
const week: ReadonlyArray<CivilDate> = Array.from({ length: 7 }, (_value: unknown, index: number): CivilDate =>
  addDays(monday, index),
);

function event(id: string, overrides: Partial<CalendarOccurrence>): CalendarOccurrence {
  const eventId: string = `event-${id}`;
  if (!isCalendarEventId(eventId)) {
    throw new Error('Bad id.');
  }
  return sampleOccurrence({ eventId, title: id, ...overrides });
}

function summary(bars: ReadonlyArray<PlacedBar>): ReadonlyArray<string> {
  return bars.map(
    (bar: PlacedBar): string =>
      `${bar.occurrence.title} ${String(bar.first)}+${String(bar.span)} lane ${String(bar.lane)}${bar.continuesBefore ? ' <' : ''}${bar.continuesAfter ? ' >' : ''}`,
  );
}

describe('layoutBars', (): void => {
  it('draws an all-day event over several days as one bar, stacking those that share a day', (): void => {
    const bars: ReadonlyArray<PlacedBar> = layoutBars(
      week,
      [
        event('trip', { isAllDay: true, start: '2026-12-08', end: '2026-12-11' }),
        event('birthday', { isAllDay: true, start: '2026-12-09', end: '2026-12-10' }),
        event('holiday', { isAllDay: true, start: '2026-12-12', end: '2026-12-13' }),
      ],
      'UTC',
      false,
    );

    expect(summary(bars)).toEqual(['trip 1+3 lane 0', 'birthday 2+1 lane 1', 'holiday 5+1 lane 0']);
  });

  it('cuts a bar at the edges of the row, saying it goes on', (): void => {
    const bars: ReadonlyArray<PlacedBar> = layoutBars(
      week,
      [event('leave', { isAllDay: true, start: '2026-12-01', end: '2026-12-20' })],
      'UTC',
      false,
    );

    expect(summary(bars)).toEqual(['leave 0+7 lane 0 < >']);
  });

  it('makes a timed event past midnight a bar only when asked, and leaves a single day’s alone', (): void => {
    const overnight: CalendarOccurrence = event('flight', {
      start: '2026-12-08T22:00:00.000Z',
      end: '2026-12-09T06:00:00.000Z',
    });
    const lunch: CalendarOccurrence = event('lunch', {});

    expect(summary(layoutBars(week, [overnight, lunch], 'UTC', true))).toEqual(['flight 1+2 lane 0']);
    expect(layoutBars(week, [overnight, lunch], 'UTC', false)).toEqual([]);
  });
});
