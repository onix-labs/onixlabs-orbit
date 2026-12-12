/**
 * How a monthly or yearly custom repeat picks its day.
 */
export enum MonthlyRepeat {
  /** The same day of the month as the first ("on day 15"). */
  DayOfMonth = 'day-of-month',
  /** The same weekday of the month as the first ("on the second Tuesday", or the last). */
  WeekdayOfMonth = 'weekday-of-month',
}
