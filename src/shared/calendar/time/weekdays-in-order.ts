import { Weekday } from './weekday';

/**
 * The weekdays from Sunday, in JavaScript's order, so `weekdaysInOrder[date.getDay()]` names a day.
 */
export const weekdaysInOrder: ReadonlyArray<Weekday> = [
  Weekday.Sunday,
  Weekday.Monday,
  Weekday.Tuesday,
  Weekday.Wednesday,
  Weekday.Thursday,
  Weekday.Friday,
  Weekday.Saturday,
];
