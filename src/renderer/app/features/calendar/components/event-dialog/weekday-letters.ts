import { Weekday } from '@shared/calendar/time/weekday';

/**
 * What the weekday buttons show: two letters, so Tuesday and Thursday differ.
 */
export const weekdayLetters: ReadonlyMap<Weekday, string> = new Map<Weekday, string>([
  [Weekday.Monday, 'Mo'],
  [Weekday.Tuesday, 'Tu'],
  [Weekday.Wednesday, 'We'],
  [Weekday.Thursday, 'Th'],
  [Weekday.Friday, 'Fr'],
  [Weekday.Saturday, 'Sa'],
  [Weekday.Sunday, 'Su'],
]);
