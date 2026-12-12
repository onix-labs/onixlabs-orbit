import { dayDragTimes } from './day-drag-times';
import type { DayDragState } from './day-drag-state';
import type { EventTimes } from './event-times';
import type { OccurrenceMove } from './occurrence-move';

/**
 * What a finished drag by whole days asks for; `undefined` when it would leave the event where it
 * was (a copy is still made where the original is, as the user asked).
 * @param drag The drag, as it ended.
 * @param timeZone The user's zone.
 * @returns Returns the move.
 */
export function dayDragMove(drag: DayDragState, timeZone: string): OccurrenceMove | undefined {
  const times: EventTimes = dayDragTimes(drag, timeZone);
  const isSame: boolean =
    Date.parse(times.start) === Date.parse(drag.occurrence.start) &&
    Date.parse(times.end) === Date.parse(drag.occurrence.end);
  if (isSame && !drag.isCopy) {
    return undefined;
  }
  return { occurrence: drag.occurrence, start: times.start, end: times.end, isCopy: drag.isCopy };
}
