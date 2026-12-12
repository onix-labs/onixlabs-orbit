import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { CivilDate } from '@shared/calendar/time/civil-date';
import { Weekday } from '@shared/calendar/time/weekday';
import { beforeEach, describe, expect, it } from 'vitest';

import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { MiniMonth } from './mini-month';

describe('MiniMonth', (): void => {
  let fixture: ComponentFixture<MiniMonth>;

  beforeEach(async (): Promise<void> => {
    fixture = TestBed.createComponent(MiniMonth);
    fixture.componentRef.setInput('focus', { year: 2026, month: 11, day: 20 });
    fixture.componentRef.setInput('today', { year: 2026, month: 11, day: 20 });
    fixture.componentRef.setInput('weekStart', Weekday.Monday);
    await fixture.whenStable();
  });

  it('marks today and the chosen day', (): void => {
    const today: HTMLElement | undefined = queryByTestId(fixture, 'mini-day-2026-11-20');
    expect(today?.getAttribute('aria-current')).toBe('date');
    expect(today?.classList.contains('mini__day--selected')).toBe(true);
    expect(queryByTestId(fixture, 'mini-day-2026-10-26')).toBeDefined();
  });

  it('emits the day the user picks', (): void => {
    const seen: Array<CivilDate> = [];
    fixture.componentInstance.pick.subscribe((date: CivilDate): void => {
      seen.push(date);
    });
    queryByTestId(fixture, 'mini-day-2026-11-03')?.click();
    expect(seen).toEqual([{ year: 2026, month: 11, day: 3 }]);
  });

  it('shows no week numbers unless asked', (): void => {
    expect(queryByTestId(fixture, 'mini-week-2026-11-16')).toBeUndefined();
  });

  it('numbers each week when asked', async (): Promise<void> => {
    fixture.componentRef.setInput('showWeekNumbers', true);
    await fixture.whenStable();

    expect(queryByTestId(fixture, 'mini-week-2026-11-16')?.textContent.trim()).toBe('47');
    expect(queryByTestId(fixture, 'mini-week-2026-10-26')?.getAttribute('aria-label')).toBe('Week 44');
  });
});
