/**
 * Repeats the event window's Custom… builder makes, as RRULE text, for checking that each kind of
 * calendar reads back what Orbit wrote. Each suits a series starting Tuesday 24 November 2026.
 */
export const customPatterns: ReadonlyArray<string> = [
  'FREQ=WEEKLY;INTERVAL=2;UNTIL=20270301T235959Z;BYDAY=TU,TH',
  'FREQ=WEEKLY;INTERVAL=3;BYDAY=TU',
  'FREQ=DAILY;INTERVAL=4;COUNT=20',
  'FREQ=MONTHLY;BYMONTHDAY=24',
  'FREQ=MONTHLY;COUNT=10;BYDAY=-1TU',
  'FREQ=YEARLY;BYMONTH=11;BYDAY=4TU',
];
