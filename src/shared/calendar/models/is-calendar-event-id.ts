import type { CalendarEventId } from './calendar-event-id';

/**
 * Checks that a value has the shape of an event id (`event-` followed by letters, digits or dashes).
 * @param value The value.
 * @returns Returns `true` when it does.
 */
export function isCalendarEventId(value: unknown): value is CalendarEventId {
  return typeof value === 'string' && /^event-[a-z0-9-]{1,80}$/.test(value);
}
