import { RecurrenceFrequency } from '@shared/calendar/models/recurrence-frequency';
import type { RecurrenceRule } from '@shared/calendar/models/recurrence-rule';
import { formatRecurrenceRule } from '@shared/calendar/recurrence/format-recurrence-rule';
import { parseRecurrenceRule } from '@shared/calendar/recurrence/parse-recurrence-rule';
import type { CivilDate } from '@shared/calendar/time/civil-date';
import { Weekday } from '@shared/calendar/time/weekday';
import { describe, expect, it } from 'vitest';

import type { CustomRepeat } from '../../../../shared/ui/repeat-builder/custom-repeat';
import { customRepeatOfRule } from './custom-repeat-of-rule';
import { describeRepeat } from './describe-repeat';
import { MonthlyRepeat } from '../../../../shared/ui/repeat-builder/monthly-repeat';
import { ruleForCustomRepeat } from './rule-for-custom-repeat';

/** Tuesday 24 November 2026: the fourth, and the last, Tuesday of its month. */
const tuesday: CivilDate = { year: 2026, month: 11, day: 24 };

function rule(text: string): RecurrenceRule {
  const parsed: RecurrenceRule | undefined = parseRecurrenceRule(text, false, 'Europe/London');
  if (parsed === undefined) {
    throw new Error(text);
  }
  return parsed;
}

describe('the Custom… repeat builder', (): void => {
  it.each<readonly [CustomRepeat, string]>([
    [
      {
        frequency: RecurrenceFrequency.Weekly,
        interval: 2,
        weekdays: [Weekday.Thursday, Weekday.Tuesday],
        monthly: MonthlyRepeat.DayOfMonth,
      },
      'FREQ=WEEKLY;INTERVAL=2;BYDAY=TU,TH',
    ],
    [
      {
        frequency: RecurrenceFrequency.Weekly,
        interval: 3,
        weekdays: [Weekday.Tuesday],
        monthly: MonthlyRepeat.DayOfMonth,
      },
      'FREQ=WEEKLY;INTERVAL=3;BYDAY=TU',
    ],
    [
      { frequency: RecurrenceFrequency.Daily, interval: 4, weekdays: [], monthly: MonthlyRepeat.DayOfMonth },
      'FREQ=DAILY;INTERVAL=4',
    ],
    [
      { frequency: RecurrenceFrequency.Monthly, interval: 1, weekdays: [], monthly: MonthlyRepeat.DayOfMonth },
      'FREQ=MONTHLY;BYMONTHDAY=24',
    ],
    [
      { frequency: RecurrenceFrequency.Monthly, interval: 2, weekdays: [], monthly: MonthlyRepeat.WeekdayOfMonth },
      'FREQ=MONTHLY;INTERVAL=2;BYDAY=-1TU',
    ],
    [
      { frequency: RecurrenceFrequency.Yearly, interval: 1, weekdays: [], monthly: MonthlyRepeat.WeekdayOfMonth },
      'FREQ=YEARLY;BYMONTH=11;BYDAY=-1TU',
    ],
  ])('writes %o as %s and reads it back', (custom: CustomRepeat, text: string): void => {
    const written: RecurrenceRule = ruleForCustomRepeat(custom, tuesday, Weekday.Monday);
    expect(formatRecurrenceRule(written)).toBe(text);
    const read: CustomRepeat | undefined = customRepeatOfRule(rule(text), tuesday);
    expect(
      read === undefined ? undefined : formatRecurrenceRule(ruleForCustomRepeat(read, tuesday, Weekday.Monday)),
    ).toBe(text);
  });

  it('leaves to another app a rule it cannot describe', (): void => {
    expect(customRepeatOfRule(rule('FREQ=MONTHLY;BYDAY=MO,WE;BYSETPOS=2'), tuesday)).toBeUndefined();
    expect(customRepeatOfRule(rule('FREQ=YEARLY;BYWEEKNO=20;BYDAY=MO'), tuesday)).toBeUndefined();
    expect(customRepeatOfRule(rule('FREQ=DAILY;BYHOUR=9'), tuesday)).toBeUndefined();
  });

  it('says the repeat in words', (): void => {
    expect(
      describeRepeat(rule('FREQ=WEEKLY;INTERVAL=2;BYDAY=TU,TH;UNTIL=20270301T235959Z'), tuesday, 'Europe/London'),
    ).toBe('Every 2 weeks on Tue and Thu until 1 March 2027');
    expect(describeRepeat(rule('FREQ=MONTHLY;BYDAY=-1FR;COUNT=10'), tuesday, 'UTC')).toBe(
      'Every month on the last Friday, 10 times',
    );
    expect(describeRepeat(rule('FREQ=MONTHLY;BYMONTHDAY=15'), tuesday, 'UTC')).toBe('Every month on day 15');
    expect(describeRepeat(rule('FREQ=YEARLY;BYMONTH=11;BYDAY=2TU'), tuesday, 'UTC')).toBe(
      'Every year on the second Tuesday of November',
    );
    expect(describeRepeat(rule('FREQ=DAILY;INTERVAL=3;UNTIL=20261231T235959Z'), tuesday, 'UTC')).toBe(
      'Every 3 days until 31 December',
    );
  });
});
