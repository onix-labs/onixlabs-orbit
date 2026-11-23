import { RecurrenceFrequency } from '@shared/calendar/models/recurrence-frequency';
import type { RecurrenceRule } from '@shared/calendar/models/recurrence-rule';
import { Weekday } from '@shared/calendar/time/weekday';

/**
 * A rule that gives only the series' first start: for a series of extra dates (RDATE) alone.
 */
export const onceRule: RecurrenceRule = {
  frequency: RecurrenceFrequency.Daily,
  interval: 1,
  count: 1,
  byDay: [],
  byMonthDay: [],
  byMonth: [],
  bySetPosition: [],
  weekStart: Weekday.Monday,
};
