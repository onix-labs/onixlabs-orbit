import type { Weekday } from './weekday';
import { weekdaysInOrder } from './weekdays-in-order';

/**
 * A weekday's number, with Sunday as 0.
 * @param weekday The weekday.
 * @returns Returns 0 to 6.
 */
export function weekdayIndex(weekday: Weekday): number {
  return weekdaysInOrder.indexOf(weekday);
}
