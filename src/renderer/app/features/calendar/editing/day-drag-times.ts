import { eventTimeRange } from '@shared/calendar/recurrence/event-time-range';
import { addDays } from '@shared/calendar/time/add-days';
import type { CivilDate } from '@shared/calendar/time/civil-date';
import { compareCivilDates } from '@shared/calendar/time/compare-civil-dates';
import { formatCivilDate } from '@shared/calendar/time/format-civil-date';
import { parseCivilDate } from '@shared/calendar/time/parse-civil-date';

import { DayDragKind } from './day-drag-kind';
import type { DayDragState } from './day-drag-state';
import type { EventTimes } from './event-times';
import { shiftInstant } from './shift-instant';

/**
 * Where a drag by whole days puts its occurrence. Moving keeps a timed event's times of day (on
 * the wall clock, across a change of the clocks too) and its length; stretching moves an all-day
 * event's first or last day, never past the other.
 * @param drag The drag.
 * @param timeZone The user's zone.
 * @returns Returns the new times.
 */
export function dayDragTimes(drag: DayDragState, timeZone: string): EventTimes {
  const { occurrence } = drag;
  const days: number = drag.index - drag.originIndex;
  const first: CivilDate | undefined = occurrence.isAllDay ? parseCivilDate(occurrence.start) : undefined;
  const after: CivilDate | undefined = occurrence.isAllDay ? parseCivilDate(occurrence.end) : undefined;
  if (first === undefined || after === undefined) {
    const start: number = eventTimeRange(occurrence.start, timeZone);
    const end: number = eventTimeRange(occurrence.end, timeZone);
    const movedStart: number = shiftInstant(start, days * 1440, timeZone);
    return {
      start: new Date(movedStart).toISOString(),
      end: new Date(movedStart + (end - start)).toISOString(),
      isAllDay: false,
    };
  }
  switch (drag.kind) {
    case DayDragKind.Move:
      return {
        start: formatCivilDate(addDays(first, days)),
        end: formatCivilDate(addDays(after, days)),
        isAllDay: true,
      };
    case DayDragKind.StretchStart: {
      const start: CivilDate = addDays(first, days);
      const last: CivilDate = addDays(after, -1);
      return {
        start: formatCivilDate(compareCivilDates(start, last) > 0 ? last : start),
        end: occurrence.end,
        isAllDay: true,
      };
    }
    case DayDragKind.StretchEnd: {
      const end: CivilDate = addDays(after, days);
      const least: CivilDate = addDays(first, 1);
      return {
        start: occurrence.start,
        end: formatCivilDate(compareCivilDates(end, least) < 0 ? least : end),
        isAllDay: true,
      };
    }
  }
}
