import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';
import { eventTimeRange } from '@shared/calendar/recurrence/event-time-range';
import { addDays } from '@shared/calendar/time/add-days';
import type { CivilDate } from '@shared/calendar/time/civil-date';
import { startOfDay } from '@shared/calendar/time/start-of-day';
import type { PositionedOccurrence } from './positioned-occurrence';
import { wallMinute } from './wall-minute';

const shortest: number = 20;

interface Placed {
  readonly occurrence: CalendarOccurrence;
  readonly startMinute: number;
  readonly endMinute: number;
  readonly continuesBefore: boolean;
  readonly continuesAfter: boolean;
  column: number;
}

/**
 * Places a day's timed occurrences in its column. Occurrences that overlap share the width:
 * each cluster of overlapping occurrences gets as many columns as it needs at its busiest, and each
 * occurrence takes the first free one.
 * @param occurrences The occurrences (any day; those not on this day are ignored).
 * @param day The day.
 * @param timeZone The user's zone.
 * @returns Returns the placed occurrences.
 */
export function layoutDay(
  occurrences: ReadonlyArray<CalendarOccurrence>,
  day: CivilDate,
  timeZone: string,
): ReadonlyArray<PositionedOccurrence> {
  const dayStart: number = startOfDay(day, timeZone);
  const dayEnd: number = startOfDay(addDays(day, 1), timeZone);
  const placed: Array<Placed> = occurrences
    .filter((occurrence: CalendarOccurrence): boolean => !occurrence.isAllDay)
    .flatMap((occurrence: CalendarOccurrence): ReadonlyArray<Placed> => {
      const start: number = eventTimeRange(occurrence.start, timeZone);
      const end: number = eventTimeRange(occurrence.end, timeZone);
      if (!(start < dayEnd && (end > dayStart || (end === start && start >= dayStart)))) {
        return [];
      }
      const startMinute: number = start <= dayStart ? 0 : wallMinute(start, timeZone);
      const endMinute: number = end >= dayEnd ? 1440 : wallMinute(end, timeZone);
      return [
        {
          occurrence,
          startMinute,
          endMinute: Math.min(1440, Math.max(endMinute, startMinute + shortest)),
          continuesBefore: start < dayStart,
          continuesAfter: end > dayEnd,
          column: 0,
        },
      ];
    })
    .sort(
      (left: Placed, right: Placed): number => left.startMinute - right.startMinute || right.endMinute - left.endMinute,
    );
  const result: Array<PositionedOccurrence> = [];
  let cluster: Array<Placed> = [];
  let clusterEnd: number = -1;
  const flush: () => void = (): void => {
    const columns: number = Math.max(1, ...cluster.map((item: Placed): number => item.column + 1));
    for (const item of cluster) {
      result.push({ ...item, columns });
    }
    cluster = [];
  };
  for (const item of placed) {
    if (item.startMinute >= clusterEnd && cluster.length > 0) {
      flush();
    }
    const busy: ReadonlySet<number> = new Set<number>(
      cluster
        .filter((other: Placed): boolean => other.endMinute > item.startMinute)
        .map((other: Placed): number => other.column),
    );
    let column: number = 0;
    while (busy.has(column)) {
      column++;
    }
    item.column = column;
    cluster.push(item);
    clusterEnd = Math.max(clusterEnd, item.endMinute);
  }
  if (cluster.length > 0) {
    flush();
  }
  return result;
}
