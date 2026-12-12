import { RecurrenceFrequency } from '@shared/calendar/models/recurrence-frequency';
import type { RecurrenceRule } from '@shared/calendar/models/recurrence-rule';
import type { CivilDate } from '@shared/calendar/time/civil-date';
import { Weekday } from '@shared/calendar/time/weekday';
import { describe, expect, it } from 'vitest';

import { RepeatChoice } from './repeat-choice';
import { RepeatEndChoice } from '../../../../shared/ui/repeat-builder/repeat-end-choice';
import { repeatEndOfRule, repeatOfRule } from './repeat-of-rule';
import { ruleForRepeat } from './rule-for-repeat';

const lastTuesday: CivilDate = { year: 2026, month: 11, day: 24 };

describe('repeat choices', (): void => {
  it.each(
    Object.values(RepeatChoice).filter(
      (choice: RepeatChoice): boolean =>
        choice !== RepeatChoice.Custom && choice !== RepeatChoice.Builder && choice !== RepeatChoice.None,
    ),
  )('reads back %s', (choice: RepeatChoice): void => {
    const rule: RecurrenceRule | undefined = ruleForRepeat(
      choice,
      lastTuesday,
      { choice: RepeatEndChoice.Never, count: 1, until: '' },
      false,
      'Europe/London',
      Weekday.Monday,
    );
    expect(repeatOfRule(rule, lastTuesday)).toBe(choice);
  });

  it('writes the last Tuesday of the month', (): void => {
    expect(
      ruleForRepeat(
        RepeatChoice.MonthlyWeekday,
        lastTuesday,
        { choice: RepeatEndChoice.After, count: 6, until: '' },
        false,
        'UTC',
        Weekday.Monday,
      ),
    ).toMatchObject({
      frequency: RecurrenceFrequency.Monthly,
      byDay: [{ weekday: Weekday.Tuesday, ordinal: -1 }],
      count: 6,
    });
  });

  it('ends at the end of the chosen day in the event zone', (): void => {
    const rule: RecurrenceRule | undefined = ruleForRepeat(
      RepeatChoice.Daily,
      lastTuesday,
      { choice: RepeatEndChoice.OnDate, count: 1, until: '2026-12-01' },
      false,
      'Europe/London',
      Weekday.Monday,
    );
    expect(rule?.until).toBe('2026-12-01T23:59:59.000Z');
    expect(repeatEndOfRule(rule, 'Europe/London', '')).toEqual({
      choice: RepeatEndChoice.OnDate,
      count: 10,
      until: '2026-12-01',
    });
  });

  it('keeps a rule from another app', (): void => {
    const rule: RecurrenceRule = {
      frequency: RecurrenceFrequency.Weekly,
      interval: 3,
      byDay: [{ weekday: Weekday.Monday }, { weekday: Weekday.Thursday }],
      byMonthDay: [],
      byMonth: [],
      bySetPosition: [],
      weekStart: Weekday.Monday,
    };
    expect(repeatOfRule(rule, lastTuesday)).toBe(RepeatChoice.Custom);
  });
});
