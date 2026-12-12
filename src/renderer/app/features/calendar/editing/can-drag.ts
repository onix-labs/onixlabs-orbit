import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';

/**
 * Whether the user may drag an occurrence to new times: not someone else's invitation, nor an
 * event of a calendar they can only read.
 * @param occurrence The occurrence.
 * @returns Returns `true` when it can be dragged.
 */
export function canDrag(occurrence: CalendarOccurrence): boolean {
  return !occurrence.isReadOnly && !occurrence.isInvitation;
}
