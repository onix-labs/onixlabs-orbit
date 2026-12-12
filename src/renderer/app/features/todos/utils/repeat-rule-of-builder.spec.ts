import { RecurrenceFrequency } from '@shared/calendar/models/recurrence-frequency';
import { Weekday as CalendarWeekday } from '@shared/calendar/time/weekday';
import { RepeatFrequency } from '@shared/todos/repeat-frequency';
import type { RepeatRule } from '@shared/todos/repeat-rule';
import { Weekday } from '@shared/todos/weekday';
import { describe, expect, it } from 'vitest';

import { MonthlyRepeat } from '../../../shared/ui/repeat-builder/monthly-repeat';
import type { RepeatBuilderValue } from '../../../shared/ui/repeat-builder/repeat-builder-value';
import { RepeatEndChoice } from '../../../shared/ui/repeat-builder/repeat-end-choice';
import { repeatBuilderOf } from './repeat-builder-of';
import { repeatRuleOfBuilder } from './repeat-rule-of-builder';

describe('repeatRuleOfBuilder and repeatBuilderOf', (): void => {
  it('turns "the first Monday, until a day" into a to-do repeat and back', (): void => {
    const value: RepeatBuilderValue = {
      repeat: {
        frequency: RecurrenceFrequency.Monthly,
        interval: 1,
        weekdays: [CalendarWeekday.Monday],
        monthly: MonthlyRepeat.WeekdayOfMonth,
      },
      end: { choice: RepeatEndChoice.OnDate, count: 1, until: '2027-03-01' },
    };

    // Monday 7 December 2026 is the first Monday of its month.
    const rule: RepeatRule = repeatRuleOfBuilder(value, '2026-12-07');

    expect(rule).toEqual({
      frequency: RepeatFrequency.Monthly,
      interval: 1,
      weekdays: [],
      weekOfMonth: 1,
      until: '2027-03-01',
    });
    expect(repeatBuilderOf(rule, '2026-12-07')).toEqual(value);
  });

  it('keeps weekly weekdays, and leaves out an end that never comes', (): void => {
    const rule: RepeatRule = { frequency: RepeatFrequency.Weekly, interval: 2, weekdays: [Weekday.Thursday] };

    const value: RepeatBuilderValue = repeatBuilderOf(rule, '2026-11-26');

    expect(value.repeat.weekdays).toEqual([CalendarWeekday.Thursday]);
    expect(value.end).toEqual({ choice: RepeatEndChoice.Never, count: 1, until: '2027-02-26' });
    expect(repeatRuleOfBuilder(value, '2026-11-26')).toEqual(rule);
  });
});
