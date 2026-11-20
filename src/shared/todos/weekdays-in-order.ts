import { Weekday } from './weekday';

/**
 * Every weekday, indexed as `Date.getDay()` numbers them.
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
