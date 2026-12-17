import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { CalendarColor } from '@shared/calendar/models/calendar-color';
import type { CalendarEventId } from '@shared/calendar/models/calendar-event-id';
import type { CalendarId } from '@shared/calendar/models/calendar-id';
import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';
import { isCalendarEventId } from '@shared/calendar/models/is-calendar-event-id';
import { isCalendarId } from '@shared/calendar/models/is-calendar-id';
import { ResponseStatus } from '@shared/calendar/models/response-status';
import { describe, expect, it } from 'vitest';

import { hostElement } from '../../../../../../testing/host-element';
import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { SearchResults } from './search-results';

function occurrence(title: string, start: string, isRecurring: boolean = false): CalendarOccurrence {
  const eventId: string = `event-${title.toLowerCase()}`;
  const calendarId: string = 'calendar-test';
  if (!isCalendarEventId(eventId) || !isCalendarId(calendarId)) {
    throw new Error('Bad ids.');
  }
  const id: CalendarEventId = eventId;
  const calendar: CalendarId = calendarId;
  return {
    eventId: id,
    calendarId: calendar,
    uid: `${title}@test`,
    title,
    location: 'Smile Studio',
    onlineMeetingUrl: '',
    isAllDay: false,
    start,
    end: new Date(Date.parse(start) + 3_600_000).toISOString(),
    timeZone: 'Europe/London',
    isRecurring,
    isInvitation: false,
    myResponse: ResponseStatus.None,
    hasAttendees: false,
    color: CalendarColor.Blue,
    isReadOnly: false,
  };
}

async function shown(
  upcoming: ReadonlyArray<CalendarOccurrence>,
  past: ReadonlyArray<CalendarOccurrence>,
): Promise<ComponentFixture<SearchResults>> {
  const fixture: ComponentFixture<SearchResults> = TestBed.createComponent(SearchResults);
  fixture.componentRef.setInput('result', { upcoming, past });
  fixture.componentRef.setInput('timeZone', 'Europe/London');
  await fixture.whenStable();
  return fixture;
}

describe('SearchResults', (): void => {
  it('lists what is to come apart from what has been, with dates', async (): Promise<void> => {
    const fixture: ComponentFixture<SearchResults> = await shown(
      [occurrence('Dentist', '2026-12-01T10:00:00.000Z'), occurrence('Review', '2026-12-07T09:00:00.000Z', true)],
      [occurrence('Check-up', '2026-06-01T10:00:00.000Z')],
    );

    expect(queryByTestId(fixture, 'calendar-search-upcoming')?.textContent).toContain('Dentist');
    expect(queryByTestId(fixture, 'calendar-search-upcoming')?.textContent).toContain('Review');
    expect(queryByTestId(fixture, 'calendar-search-past')?.textContent).toContain('Check-up');
    expect(queryByTestId(fixture, 'calendar-search-past')?.textContent).toContain('2026');
    expect(hostElement(fixture).querySelector('[aria-label="Repeats"]')).not.toBeNull();
  });

  it('opens the event chosen', async (): Promise<void> => {
    const fixture: ComponentFixture<SearchResults> = await shown(
      [occurrence('Dentist', '2026-12-01T10:00:00.000Z')],
      [],
    );
    const opened: Array<CalendarOccurrence> = [];
    fixture.componentInstance.open.subscribe((chosen: CalendarOccurrence): void => {
      opened.push(chosen);
    });

    queryByTestId(fixture, 'calendar-search-result')?.click();

    expect(opened.map((chosen: CalendarOccurrence): string => chosen.title)).toEqual(['Dentist']);
  });

  it('says when nothing matches', async (): Promise<void> => {
    const fixture: ComponentFixture<SearchResults> = await shown([], []);

    expect(hostElement(fixture).textContent).toContain('Nothing matches');
    expect(queryByTestId(fixture, 'calendar-search-accounts')).toBeUndefined();
  });

  it('says the accounts are being asked, under what this computer found, and not yet that nothing matches', async (): Promise<void> => {
    const fixture: ComponentFixture<SearchResults> = await shown([], []);

    fixture.componentRef.setInput('isSearchingAccounts', true);
    await fixture.whenStable();

    expect(queryByTestId(fixture, 'calendar-search-accounts')?.textContent).toContain('Searching your accounts…');
    expect(hostElement(fixture).textContent).not.toContain('Nothing matches');
  });
});
