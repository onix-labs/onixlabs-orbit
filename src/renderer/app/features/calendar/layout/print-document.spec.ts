import { CalendarColor } from '@shared/calendar/models/calendar-color';
import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';
import { CalendarViewKind } from '@shared/calendar/models/calendar-view-kind';
import { defaultCalendarSettings } from '@shared/calendar/models/default-calendar-settings';
import { isCalendarEventId } from '@shared/calendar/models/is-calendar-event-id';
import { isCalendarId } from '@shared/calendar/models/is-calendar-id';
import { ResponseStatus } from '@shared/calendar/models/response-status';
import type { CivilDate } from '@shared/calendar/time/civil-date';
import { Weekday } from '@shared/calendar/time/weekday';
import { describe, expect, it } from 'vitest';

import { printDocument } from './print-document';
import type { PrintableView } from './printable-view';
import { viewDays } from './view-days';

const friday: CivilDate = { year: 2026, month: 11, day: 20 };

function event(title: string, start: string, end: string, location: string = ''): CalendarOccurrence {
  const eventId: string = `event-${title.toLowerCase().replace(/[^a-z0-9]/g, '')}`;
  const calendarId: string = 'calendar-1';
  if (!isCalendarEventId(eventId) || !isCalendarId(calendarId)) {
    throw new Error('Bad ids.');
  }
  return {
    eventId,
    calendarId,
    uid: title,
    title,
    location,
    onlineMeetingUrl: '',
    isAllDay: false,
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

function viewOf(view: CalendarViewKind, occurrences: ReadonlyArray<CalendarOccurrence>): PrintableView {
  return {
    view,
    title: 'The heading',
    days: viewDays(view, friday, defaultCalendarSettings),
    focus: friday,
    weekStart: Weekday.Monday,
    occurrences,
    timeZone: 'UTC',
  };
}

describe('printDocument', (): void => {
  const planning: CalendarOccurrence = event(
    'Planning <draft>',
    '2026-11-20T09:00:00.000Z',
    '2026-11-20T10:00:00.000Z',
    'Room "4"',
  );

  it('lists each day of a week, saying when one is free', (): void => {
    const html: string = printDocument(viewOf(CalendarViewKind.Week, [planning]));

    expect(html).toContain('<h1>The heading</h1>');
    expect(html.match(/<section>/g)).toHaveLength(7);
    expect(html).toContain('Planning &lt;draft&gt;');
    expect(html).toContain('Room &quot;4&quot;');
    expect(html).toContain('Nothing planned');
    expect(html).not.toContain('<script');
  });

  it('draws the month as a table of weeks', (): void => {
    const html: string = printDocument(viewOf(CalendarViewKind.Month, [planning]));

    expect(html.match(/<tr>/g)).toHaveLength(7);
    expect(html.match(/<td/g)).toHaveLength(42);
    expect(html).toContain('Planning &lt;draft&gt;');
  });

  it('lists only the busy days of the agenda', (): void => {
    const html: string = printDocument(viewOf(CalendarViewKind.Agenda, [planning]));

    expect(html.match(/<section>/g)).toHaveLength(1);
    expect(printDocument(viewOf(CalendarViewKind.Agenda, []))).toContain('Nothing planned');
  });

  it('loads and runs nothing', (): void => {
    expect(printDocument(viewOf(CalendarViewKind.Day, []))).toContain("default-src 'none'");
  });
});
