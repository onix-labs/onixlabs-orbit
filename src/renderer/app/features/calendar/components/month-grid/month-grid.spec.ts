import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { CalendarViewKind } from '@shared/calendar/models/calendar-view-kind';
import { defaultCalendarSettings } from '@shared/calendar/models/default-calendar-settings';
import type { CivilDate } from '@shared/calendar/time/civil-date';
import { civilDateOf } from '@shared/calendar/time/civil-date-of';
import { formatCivilDate } from '@shared/calendar/time/format-civil-date';
import { systemTimeZone } from '@shared/calendar/time/system-time-zone';
import { Weekday } from '@shared/calendar/time/weekday';
import { beforeEach, describe, expect, it } from 'vitest';

import { PreviewCalendar } from '../../../../core/platform/preview-calendar';
import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { viewDays } from '../../layout/view-days';
import { MonthGrid } from './month-grid';

describe('MonthGrid', (): void => {
  let fixture: ComponentFixture<MonthGrid>;
  const today: CivilDate = civilDateOf(Date.now(), systemTimeZone());

  beforeEach(async (): Promise<void> => {
    const days: ReadonlyArray<CivilDate> = viewDays(CalendarViewKind.Month, today, defaultCalendarSettings);
    const start: string = new Date(
      Date.UTC(days[0]?.year ?? 2026, (days[0]?.month ?? 1) - 1, days[0]?.day ?? 1) - 86_400_000,
    ).toISOString();
    const end: string = new Date(Date.now() + 60 * 86_400_000).toISOString();
    fixture = TestBed.createComponent(MonthGrid);
    fixture.componentRef.setInput('days', days);
    fixture.componentRef.setInput('focus', today);
    fixture.componentRef.setInput('today', today);
    fixture.componentRef.setInput('weekStart', Weekday.Monday);
    fixture.componentRef.setInput('occurrences', await new PreviewCalendar().listOccurrences({ start, end }));
    fixture.componentRef.setInput('timeZone', systemTimeZone());
    await fixture.whenStable();
  });

  it('draws six weeks with today marked', (): void => {
    const cell: HTMLElement | undefined = queryByTestId(fixture, `month-day-${formatCivilDate(today)}`);
    expect(cell?.classList.contains('month__day--today')).toBe(true);
    expect(queryByTestId(fixture, 'month-grid')?.querySelectorAll('.month__day')).toHaveLength(42);
  });

  it('numbers the weeks only when asked', async (): Promise<void> => {
    expect(queryByTestId(fixture, 'month-week-0')).toBeUndefined();

    fixture.componentRef.setInput(
      'days',
      viewDays(CalendarViewKind.Month, { year: 2026, month: 11, day: 20 }, defaultCalendarSettings),
    );
    fixture.componentRef.setInput('showWeekNumbers', true);
    await fixture.whenStable();

    expect(queryByTestId(fixture, 'month-week-0')?.textContent.trim()).toBe('44');
    expect(queryByTestId(fixture, 'month-week-5')?.getAttribute('aria-label')).toBe('Week 49');
  });
});
