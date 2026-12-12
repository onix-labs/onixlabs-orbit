import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';
import { eventTimeRange } from '@shared/calendar/recurrence/event-time-range';
import { addDays } from '@shared/calendar/time/add-days';
import type { CivilDate } from '@shared/calendar/time/civil-date';
import { startOfDay } from '@shared/calendar/time/start-of-day';

import type { BarSpan } from './bar-span';
import type { PlacedBar } from './placed-bar';

/**
 * Lays out the occurrences drawn as bars across a row of days: all-day events, and with
 * `includeTimed` timed events that run past midnight. Each is one bar however many days it covers;
 * bars that share a day take separate lanes, the earliest and longest first.
 * @param days The row's days, in order.
 * @param occurrences The occurrences (those not in the row, or not bars, are left out).
 * @param timeZone The user's zone.
 * @param includeTimed Whether timed events over several days are bars too.
 * @returns Returns the bars.
 */
export function layoutBars(
  days: ReadonlyArray<CivilDate>,
  occurrences: ReadonlyArray<CalendarOccurrence>,
  timeZone: string,
  includeTimed: boolean,
): ReadonlyArray<PlacedBar> {
  const first: CivilDate | undefined = days[0];
  const last: CivilDate | undefined = days.at(-1);
  if (first === undefined || last === undefined) {
    return [];
  }
  const starts: ReadonlyArray<number> = [...days, addDays(last, 1)].map((date: CivilDate): number =>
    startOfDay(date, timeZone),
  );
  const unplaced: Array<BarSpan> = [];
  for (const occurrence of occurrences) {
    const start: number = eventTimeRange(occurrence.start, timeZone);
    const end: number = Math.max(eventTimeRange(occurrence.end, timeZone), start + 1);
    const covered: ReadonlyArray<number> = days
      .map((_date: CivilDate, index: number): number => index)
      .filter((index: number): boolean => start < (starts[index + 1] ?? 0) && end > (starts[index] ?? 0));
    const from: number | undefined = covered[0];
    const to: number | undefined = covered.at(-1);
    if (from === undefined || to === undefined || !(occurrence.isAllDay || (includeTimed && covered.length > 1))) {
      continue;
    }
    unplaced.push({
      occurrence,
      first: from,
      span: to - from + 1,
      continuesBefore: start < (starts[0] ?? 0),
      continuesAfter: end > (starts.at(-1) ?? 0),
    });
  }
  unplaced.sort(
    (left: BarSpan, right: BarSpan): number =>
      left.first - right.first ||
      right.span - left.span ||
      eventTimeRange(left.occurrence.start, timeZone) - eventTimeRange(right.occurrence.start, timeZone),
  );
  // The last day each lane is taken up to.
  const laneEnds: Array<number> = [];
  return unplaced.map((bar: BarSpan): PlacedBar => {
    let lane: number = laneEnds.findIndex((taken: number): boolean => taken < bar.first);
    if (lane < 0) {
      lane = laneEnds.length;
    }
    laneEnds[lane] = bar.first + bar.span - 1;
    return { ...bar, lane };
  });
}
