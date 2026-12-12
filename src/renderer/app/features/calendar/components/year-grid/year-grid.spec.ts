import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { CalendarColor } from '@shared/calendar/models/calendar-color';
import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';
import { CalendarViewKind } from '@shared/calendar/models/calendar-view-kind';
import { defaultCalendarSettings } from '@shared/calendar/models/default-calendar-settings';
import { isCalendarEventId } from '@shared/calendar/models/is-calendar-event-id';
import { isCalendarId } from '@shared/calendar/models/is-calendar-id';
import { ResponseStatus } from '@shared/calendar/models/response-status';
import type { CivilDate } from '@shared/calendar/time/civil-date';
import { Weekday } from '@shared/calendar/time/weekday';
import { beforeEach, describe, expect, it } from 'vitest';

import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { viewDays } from '../../layout/view-days';
import { YearGrid } from './year-grid';

const friday: CivilDate = { year: 2026, month: 11, day: 20 };

function event(id: string, start: string, end: string, isAllDay: boolean = false): CalendarOccurrence {
  const eventId: string = `event-${id}`;
  const calendarId: string = 'calendar-1';
  if (!isCalendarEventId(eventId) || !isCalendarId(calendarId)) {
    throw new Error('Bad ids.');
  }
  return {
    eventId,
    calendarId,
    uid: id,
    title: id,
    location: '',
    onlineMeetingUrl: '',
    isAllDay,
    start,
    end,
    timeZone: 'UTC',
    isRecurring: false,
    isInvitation: false,
    myResponse: ResponseStatus.None,
    hasAttendees: false,
    color: CalendarColor.Blue,
    isReadOnly: false,
  };
}

describe('YearGrid', (): void => {
  let fixture: ComponentFixture<YearGrid>;

  beforeEach(async (): Promise<void> => {
    fixture = TestBed.createComponent(YearGrid);
    fixture.componentRef.setInput('days', viewDays(CalendarViewKind.Year, friday, defaultCalendarSettings));
    fixture.componentRef.setInput('today', friday);
    fixture.componentRef.setInput('weekStart', Weekday.Monday);
    fixture.componentRef.setInput('timeZone', 'UTC');
    fixture.componentRef.setInput('occurrences', [
      event('a', '2026-03-02T09:00:00.000Z', '2026-03-02T10:00:00.000Z'),
      event('b', '2026-03-02T11:00:00.000Z', '2026-03-02T12:00:00.000Z'),
      event('trip', '2026-07-01', '2026-07-04', true),
    ]);
    await fixture.whenStable();
  });

  it('draws twelve months with every day of the year', (): void => {
    const grid: HTMLElement | undefined = queryByTestId(fixture, 'year-grid');

    expect(grid?.querySelectorAll('.year__month')).toHaveLength(12);
    expect(grid?.querySelectorAll('.year__day')).toHaveLength(365);
    expect(queryByTestId(fixture, 'year-day-2026-11-20')?.getAttribute('aria-current')).toBe('date');
  });

  it('shades busy days by how full they are', (): void => {
    expect(queryByTestId(fixture, 'year-day-2026-03-02')?.classList.contains('year__day--busy-2')).toBe(true);
    expect(queryByTestId(fixture, 'year-day-2026-03-02')?.getAttribute('aria-label')).toContain('2 events');
    expect(queryByTestId(fixture, 'year-day-2026-07-03')?.classList.contains('year__day--busy-1')).toBe(true);
    expect(queryByTestId(fixture, 'year-day-2026-07-04')?.className).not.toContain('busy');
  });

  it('opens the day or the month the user picks', (): void => {
    const days: Array<CivilDate> = [];
    const months: Array<CivilDate> = [];
    fixture.componentInstance.pickDay.subscribe((date: CivilDate): void => {
      days.push(date);
    });
    fixture.componentInstance.pickMonth.subscribe((date: CivilDate): void => {
      months.push(date);
    });

    queryByTestId(fixture, 'year-day-2026-03-02')?.click();
    queryByTestId(fixture, 'year-month-2026-07-01')?.click();

    expect(days).toEqual([{ year: 2026, month: 3, day: 2 }]);
    expect(months).toEqual([{ year: 2026, month: 7, day: 1 }]);
  });
});
