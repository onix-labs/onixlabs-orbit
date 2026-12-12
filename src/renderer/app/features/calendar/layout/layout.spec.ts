import { CalendarColor } from '@shared/calendar/models/calendar-color';
import type { CalendarEventId } from '@shared/calendar/models/calendar-event-id';
import type { CalendarId } from '@shared/calendar/models/calendar-id';
import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';
import { CalendarViewKind } from '@shared/calendar/models/calendar-view-kind';
import { defaultCalendarSettings } from '@shared/calendar/models/default-calendar-settings';
import { isCalendarEventId } from '@shared/calendar/models/is-calendar-event-id';
import { isCalendarId } from '@shared/calendar/models/is-calendar-id';
import { ResponseStatus } from '@shared/calendar/models/response-status';
import type { CivilDate } from '@shared/calendar/time/civil-date';
import { formatCivilDate } from '@shared/calendar/time/format-civil-date';
import { Weekday } from '@shared/calendar/time/weekday';
import { describe, expect, it } from 'vitest';

import { layoutDay } from './layout-day';
import type { MonthCell } from './month-cell';
import { monthWeeks } from './month-weeks';
import type { PositionedOccurrence } from './positioned-occurrence';
import type { HourLabel } from '../components/time-grid/hour-label';
import { secondZoneHours } from './second-zone-hours';
import { viewDays } from './view-days';
import { weekNumberOfRow } from './week-number-of-row';

function occurrence(id: string, start: string, end: string, isAllDay: boolean = false): CalendarOccurrence {
  const eventId: string = `event-${id}`;
  const calendarId: string = 'calendar-1';
  if (!isCalendarEventId(eventId) || !isCalendarId(calendarId)) {
    throw new Error('Bad ids.');
  }
  const typedEvent: CalendarEventId = eventId;
  const typedCalendar: CalendarId = calendarId;
  return {
    eventId: typedEvent,
    calendarId: typedCalendar,
    uid: id,
    title: id,
    location: '',
    onlineMeetingUrl: '',
    isAllDay,
    start,
    end,
    timeZone: 'Europe/London',
    isRecurring: false,
    isInvitation: false,
    myResponse: ResponseStatus.None,
    hasAttendees: false,
    color: CalendarColor.Blue,
    isReadOnly: false,
  };
}

const friday: CivilDate = { year: 2026, month: 11, day: 20 };

describe('calendar layout', (): void => {
  it('works out the days of each view', (): void => {
    const keys: (view: CalendarViewKind) => ReadonlyArray<string> = (view: CalendarViewKind): ReadonlyArray<string> =>
      viewDays(view, friday, defaultCalendarSettings).map(formatCivilDate);
    expect(keys(CalendarViewKind.Day)).toEqual(['2026-11-20']);
    expect(keys(CalendarViewKind.Week)[0]).toBe('2026-11-16');
    expect(keys(CalendarViewKind.WorkWeek)).toEqual([
      '2026-11-16',
      '2026-11-17',
      '2026-11-18',
      '2026-11-19',
      '2026-11-20',
    ]);
    expect(keys(CalendarViewKind.Month)).toHaveLength(42);
    expect(keys(CalendarViewKind.Month)[0]).toBe('2026-10-26');
    expect(keys(CalendarViewKind.Year)).toHaveLength(365);
    expect(keys(CalendarViewKind.Year)[0]).toBe('2026-01-01');
    expect(keys(CalendarViewKind.Year).at(-1)).toBe('2026-12-31');
    expect(viewDays(CalendarViewKind.Year, { year: 2028, month: 2, day: 29 }, defaultCalendarSettings)).toHaveLength(
      366,
    );
    expect(
      viewDays(CalendarViewKind.Week, friday, { ...defaultCalendarSettings, weekStart: Weekday.Sunday })[0],
    ).toEqual({
      year: 2026,
      month: 11,
      day: 15,
    });
  });

  it('places overlapping events side by side', (): void => {
    const placed: ReadonlyArray<PositionedOccurrence> = layoutDay(
      [
        occurrence('a', '2026-11-20T09:00:00.000Z', '2026-11-20T10:00:00.000Z'),
        occurrence('b', '2026-11-20T09:30:00.000Z', '2026-11-20T10:30:00.000Z'),
        occurrence('c', '2026-11-20T11:00:00.000Z', '2026-11-20T11:05:00.000Z'),
        occurrence('night', '2026-11-19T22:00:00.000Z', '2026-11-20T02:00:00.000Z'),
        occurrence('holiday', '2026-11-20', '2026-11-21', true),
      ],
      friday,
      'Europe/London',
    );
    const summary: ReadonlyArray<string> = placed.map(
      (item: PositionedOccurrence): string =>
        `${item.occurrence.title} ${String(item.startMinute)}-${String(item.endMinute)} ${String(item.column)}/${String(item.columns)}`,
    );
    expect(summary).toEqual(['night 0-120 0/1', 'a 540-600 0/2', 'b 570-630 1/2', 'c 660-680 0/1']);
    expect(placed[0]?.continuesBefore).toBe(true);
  });

  it("builds the month grid with each day's events", (): void => {
    const days: ReadonlyArray<CivilDate> = viewDays(CalendarViewKind.Month, friday, defaultCalendarSettings);
    const weeks: ReadonlyArray<ReadonlyArray<MonthCell>> = monthWeeks(
      days,
      friday,
      friday,
      [occurrence('a', '2026-11-20T09:00:00.000Z', '2026-11-20T10:00:00.000Z')],
      'Europe/London',
    );
    expect(weeks).toHaveLength(6);
    const cell: MonthCell | undefined = weeks[3]?.[4];
    expect(cell).toMatchObject({ key: '2026-11-20', isToday: true, isInMonth: true });
    expect(cell?.occurrences).toHaveLength(1);
    expect(weeks[0]?.[0]?.isInMonth).toBe(false);
  });

  it("labels the user's hours with a second zone's clock", (): void => {
    const hours: ReadonlyArray<HourLabel> = secondZoneHours(friday, 'Europe/London', 'America/New_York');
    const hourIn: (instant: number, zone: string) => string = (instant: number, zone: string): string =>
      new Intl.DateTimeFormat(undefined, { hour: 'numeric', timeZone: zone }).format(instant);

    expect(hours).toHaveLength(24);
    expect(hours[0]?.label).toBe('');
    // 14:00 in London on 20 November is 09:00 in New York.
    expect(hours[14]?.label).toBe(hourIn(Date.UTC(2026, 10, 20, 14), 'America/New_York'));
    expect(hours[14]?.top).toBe(`${String((14 / 24) * 100)}%`);
  });

  it('shows the minutes of a zone a half hour apart', (): void => {
    const hours: ReadonlyArray<HourLabel> = secondZoneHours(friday, 'UTC', 'Asia/Kolkata');

    expect(hours[9]?.label).toContain('30');
  });

  it('numbers a row by the ISO week of its Thursday', (): void => {
    expect(weekNumberOfRow({ year: 2026, month: 11, day: 16 })).toBe(47);
    // Sunday 15 to Saturday 21 November: six of its days are in week 47.
    expect(weekNumberOfRow({ year: 2026, month: 11, day: 15 })).toBe(47);
    // Saturday 26 December 2026 to Friday 1 January 2027: its Thursday is in 2026's week 53.
    expect(weekNumberOfRow({ year: 2026, month: 12, day: 26 })).toBe(53);
  });
});
