import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { RecurrenceFrequency } from '@shared/calendar/models/recurrence-frequency';
import { Weekday } from '@shared/calendar/time/weekday';
import { beforeEach, describe, expect, it } from 'vitest';

import { queryByTestId } from '../../../../../testing/query-by-test-id';
import { MonthlyRepeat } from './monthly-repeat';
import { RepeatBuilder } from './repeat-builder';
import type { RepeatBuilderValue } from './repeat-builder-value';
import { RepeatEndChoice } from './repeat-end-choice';

function control(fixture: ComponentFixture<RepeatBuilder>, testId: string): HTMLInputElement | HTMLSelectElement {
  const element: Element | null | undefined = queryByTestId(fixture, testId)?.querySelector('input, select');
  if (!(element instanceof HTMLInputElement) && !(element instanceof HTMLSelectElement)) {
    throw new Error(`${testId} is missing.`);
  }
  return element;
}

describe('RepeatBuilder', (): void => {
  let fixture: ComponentFixture<RepeatBuilder>;
  let values: Array<RepeatBuilderValue>;

  beforeEach(async (): Promise<void> => {
    values = [];
    fixture = TestBed.createComponent(RepeatBuilder);
    // 7 December 2026 is the first Monday of its month.
    fixture.componentRef.setInput('start', { year: 2026, month: 12, day: 7 });
    fixture.componentRef.setInput('value', {
      repeat: {
        frequency: RecurrenceFrequency.Monthly,
        interval: 1,
        weekdays: [Weekday.Monday],
        monthly: MonthlyRepeat.DayOfMonth,
      },
      end: { choice: RepeatEndChoice.Never, count: 1, until: '' },
    });
    fixture.componentInstance.value.subscribe((value: RepeatBuilderValue): void => {
      values.push(value);
    });
    await fixture.whenStable();
  });

  it('offers the day of the month or its weekday of the month', (): void => {
    expect(queryByTestId(fixture, 'repeat-monthly')?.textContent).toContain('On day 7');
    expect(queryByTestId(fixture, 'repeat-monthly')?.textContent).toContain('first Monday');
  });

  it('reports a change to the weekday of the month, and an end date', async (): Promise<void> => {
    const monthly: HTMLInputElement | HTMLSelectElement = control(fixture, 'repeat-monthly');
    monthly.value = MonthlyRepeat.WeekdayOfMonth;
    monthly.dispatchEvent(new Event('change'));
    const end: HTMLInputElement | HTMLSelectElement = control(fixture, 'repeat-end');
    end.value = RepeatEndChoice.OnDate;
    end.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    const until: HTMLInputElement | HTMLSelectElement = control(fixture, 'repeat-until');
    until.value = '2027-03-01';
    until.dispatchEvent(new Event('input'));

    expect(values.at(-1)).toEqual({
      repeat: {
        frequency: RecurrenceFrequency.Monthly,
        interval: 1,
        weekdays: [Weekday.Monday],
        monthly: MonthlyRepeat.WeekdayOfMonth,
      },
      end: { choice: RepeatEndChoice.OnDate, count: 1, until: '2027-03-01' },
    });
  });

  it('offers only the ends it is given, and hides the rule when asked', async (): Promise<void> => {
    fixture.componentRef.setInput('endChoices', [RepeatEndChoice.Never, RepeatEndChoice.OnDate]);
    fixture.componentRef.setInput('showsRule', false);
    await fixture.whenStable();

    expect(queryByTestId(fixture, 'repeat-builder')).toBeUndefined();
    expect(queryByTestId(fixture, 'repeat-end')?.textContent).not.toContain('number of times');
  });

  it('keeps at least one weekday for a weekly repeat', async (): Promise<void> => {
    fixture.componentRef.setInput('value', {
      repeat: {
        frequency: RecurrenceFrequency.Weekly,
        interval: 1,
        weekdays: [Weekday.Monday],
        monthly: MonthlyRepeat.DayOfMonth,
      },
      end: { choice: RepeatEndChoice.Never, count: 1, until: '' },
    });
    await fixture.whenStable();

    queryByTestId(fixture, 'repeat-day-MO')?.click();
    queryByTestId(fixture, 'repeat-day-TH')?.click();

    expect(values.at(-1)?.repeat.weekdays).toEqual([Weekday.Monday, Weekday.Thursday]);
  });
});
