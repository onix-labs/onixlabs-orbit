import type { CalendarId } from './calendar-id';

/**
 * Checks that a value has the shape of a calendar id (`calendar-` followed by letters, digits or dashes).
 * @param value The value.
 * @returns Returns `true` when it does.
 */
export function isCalendarId(value: unknown): value is CalendarId {
  return typeof value === 'string' && /^calendar-[a-z0-9-]{1,80}$/.test(value);
}
