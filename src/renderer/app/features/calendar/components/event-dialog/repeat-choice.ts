/**
 * The repeats the event dialog offers.
 */
export enum RepeatChoice {
  None = 'none',
  Daily = 'daily',
  Weekdays = 'weekdays',
  Weekly = 'weekly',
  Fortnightly = 'fortnightly',
  Monthly = 'monthly',
  MonthlyWeekday = 'monthly-weekday',
  Yearly = 'yearly',
  /** A rule from another app that none of the above describes; kept as it is. */
  Custom = 'custom',
  /** The Custom… builder: every N days, weeks, months or years, as the user sets it. */
  Builder = 'builder',
}
