import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';
import type { CalendarSummary } from '@shared/calendar/models/calendar-summary';
import { CalendarViewKind } from '@shared/calendar/models/calendar-view-kind';
import { EditScope } from '@shared/calendar/models/edit-scope';
import { InvitationResponse } from '@shared/calendar/models/invitation-response';
import { ResponseStatus } from '@shared/calendar/models/response-status';
import type { PrintCalendarRequest } from '@shared/calendar/requests/print-calendar-request';
import { describe, expect, it } from 'vitest';

import { CheckedPreviewOrbitBridge } from '../../../../../testing/checked-preview-orbit-bridge';
import { flushAsync } from '../../../../../testing/flush-async';
import { CalendarViewStore } from './calendar-view-store';

async function started(): Promise<CalendarViewStore> {
  const store: CalendarViewStore = new CalendarViewStore(new CheckedPreviewOrbitBridge());
  await store.start();
  return store;
}

describe('CalendarViewStore', (): void => {
  it('shows this week of the sample calendars', async (): Promise<void> => {
    const store: CalendarViewStore = await started();
    expect(store.view()).toBe(CalendarViewKind.Week);
    expect(store.days()).toHaveLength(7);
    expect(store.calendars().map((calendar: CalendarSummary): string => calendar.name)).toEqual([
      'Orbit',
      'Calendar',
      'Family',
      'UK holidays',
    ]);
    expect(
      store.visibleOccurrences().some((occurrence: CalendarOccurrence): boolean => occurrence.title === 'Standup'),
    ).toBe(true);
    expect(store.invitations().map((occurrence: CalendarOccurrence): string => occurrence.title)).toEqual([
      'Quarterly review',
    ]);
  });

  it('hides a calendar at once', async (): Promise<void> => {
    const store: CalendarViewStore = await started();
    const work: CalendarSummary | undefined = store.calendars()[1];
    if (work === undefined) {
      throw new Error('No work calendar.');
    }
    await store.toggleCalendar(work);
    expect(
      store.visibleOccurrences().some((occurrence: CalendarOccurrence): boolean => occurrence.calendarId === work.id),
    ).toBe(false);
  });

  it('keeps a view chosen while the settings are still loading', async (): Promise<void> => {
    const store: CalendarViewStore = new CalendarViewStore(new CheckedPreviewOrbitBridge());
    const starting: Promise<void> = store.start();
    store.setView(CalendarViewKind.Agenda);
    await starting;
    expect(store.view()).toBe(CalendarViewKind.Agenda);
  });

  it('keeps a day moved to while the settings are still loading', async (): Promise<void> => {
    const store: CalendarViewStore = new CalendarViewStore(new CheckedPreviewOrbitBridge());
    const starting: Promise<void> = store.start();
    store.step(1);
    const moved: string = store.title();
    await starting;
    expect(store.title()).toBe(moved);
  });

  it('moves by a view at a time', async (): Promise<void> => {
    const store: CalendarViewStore = await started();
    const before: string = store.title();
    store.step(1);
    expect(store.title()).not.toBe(before);
    store.setView(CalendarViewKind.Month);
    expect(store.days()).toHaveLength(42);
    store.goToday();
    expect(store.focus()).toEqual(store.today());
  });

  it('prints and saves the view the user is on', async (): Promise<void> => {
    const bridge: CheckedPreviewOrbitBridge = new CheckedPreviewOrbitBridge();
    const store: CalendarViewStore = new CalendarViewStore(bridge);
    await store.start();
    store.setView(CalendarViewKind.Month);

    expect(await store.print()).toBe(true);
    const fileName: string | undefined = await store.savePdf();

    expect(fileName).toBe(`${store.title()}.pdf`);
    expect(bridge.calendar.printed.map((request: PrintCalendarRequest): string => request.title)).toEqual([
      store.title(),
      store.title(),
    ]);
    expect(bridge.calendar.printed[0]?.html).toContain('<table>');
  });

  it('moves the year view a year at a time', async (): Promise<void> => {
    const store: CalendarViewStore = await started();
    store.setView(CalendarViewKind.Year);
    const year: number = store.focus().year;

    store.step(1);

    expect(store.focus().year).toBe(year + 1);
    expect(store.title()).toBe(String(year + 1));
    expect(store.days()[0]).toEqual({ year: year + 1, month: 1, day: 1 });
  });

  it('saves, answers and deletes through the bridge', async (): Promise<void> => {
    const store: CalendarViewStore = await started();
    const calendar: CalendarSummary | undefined = store.writableCalendars()[0];
    if (calendar === undefined) {
      throw new Error('No calendar.');
    }
    const day: string = new Date().toISOString().slice(0, 10);
    expect(
      await store.save({
        scope: EditScope.Series,
        draft: {
          calendarId: calendar.id,
          title: 'Haircut',
          location: '',
          notes: '',
          onlineMeetingUrl: '',
          isAllDay: true,
          start: day,
          end: new Date(Date.parse(day) + 86_400_000).toISOString().slice(0, 10),
          timeZone: store.timeZone(),
          attendees: [],
        },
      }),
    ).toBe(true);
    expect(
      store.visibleOccurrences().some((occurrence: CalendarOccurrence): boolean => occurrence.title === 'Haircut'),
    ).toBe(true);
    const invitation: CalendarOccurrence | undefined = store.invitations()[0];
    if (invitation === undefined) {
      throw new Error('No invitation.');
    }
    await store.respond({ eventId: invitation.eventId, response: InvitationResponse.Accept });
    expect(store.invitations()).toEqual([]);
    const accepted: CalendarOccurrence | undefined = store
      .visibleOccurrences()
      .find((occurrence: CalendarOccurrence): boolean => occurrence.eventId === invitation.eventId);
    expect(accepted?.myResponse).toBe(ResponseStatus.Accepted);
    await store.remove({ eventId: invitation.eventId, scope: EditScope.Series });
    expect(
      store
        .visibleOccurrences()
        .some((occurrence: CalendarOccurrence): boolean => occurrence.eventId === invitation.eventId),
    ).toBe(false);
  });

  it('asks the accounts for a month two years back, and not for this week', async (): Promise<void> => {
    const bridge: CheckedPreviewOrbitBridge = new CheckedPreviewOrbitBridge();
    const store: CalendarViewStore = new CalendarViewStore(bridge);
    await store.start();
    expect(bridge.calendar.ensured).toEqual([]);

    store.setView(CalendarViewKind.Month);
    const today: { year: number; month: number; day: number } = store.today();
    store.goTo({ year: today.year - 2, month: today.month, day: 1 });
    await flushAsync();

    expect(bridge.calendar.ensured).toHaveLength(1);
    expect(store.isLoadingRange()).toBe(false);
  });
});
