import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';
import type { CalendarSummary } from '@shared/calendar/models/calendar-summary';
import { CalendarViewKind } from '@shared/calendar/models/calendar-view-kind';
import { EditScope } from '@shared/calendar/models/edit-scope';
import { InvitationResponse } from '@shared/calendar/models/invitation-response';
import { ResponseStatus } from '@shared/calendar/models/response-status';
import type { PrintCalendarRequest } from '@shared/calendar/requests/print-calendar-request';
import type { CalendarEvent } from '@shared/calendar/models/calendar-event';
import { RecurrenceFrequency } from '@shared/calendar/models/recurrence-frequency';
import type { RecurrenceRule } from '@shared/calendar/models/recurrence-rule';
import { addDays } from '@shared/calendar/time/add-days';
import type { CivilDate } from '@shared/calendar/time/civil-date';
import { formatCivilDate } from '@shared/calendar/time/format-civil-date';
import { Weekday } from '@shared/calendar/time/weekday';
import { describe, expect, it } from 'vitest';

import { CheckedPreviewOrbitBridge } from '../../../../../testing/checked-preview-orbit-bridge';
import { flushAsync } from '../../../../../testing/flush-async';
import type { CalendarHistoryEntry } from '../editing/calendar-history-entry';
import { CalendarStepKind } from '../editing/calendar-step-kind';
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

  describe('undoing a change to a repeating event', (): void => {
    const daily: RecurrenceRule = {
      frequency: RecurrenceFrequency.Daily,
      interval: 1,
      count: 3,
      byDay: [],
      byMonthDay: [],
      byMonth: [],
      bySetPosition: [],
      weekStart: Weekday.Monday,
    };

    /** A daily series of three on Orbit's own calendar, from the start of the days shown. */
    async function series(store: CalendarViewStore): Promise<CalendarEvent> {
      const calendar: CalendarSummary | undefined = store.writableCalendars()[0];
      const first: CivilDate | undefined = store.days()[0];
      if (calendar === undefined || first === undefined) {
        throw new Error('No calendar.');
      }
      const day: string = formatCivilDate(first);
      const saved: CalendarEvent | undefined = await store.saveEvent({
        scope: EditScope.Series,
        draft: {
          calendarId: calendar.id,
          title: 'Stretch',
          location: '',
          notes: '',
          onlineMeetingUrl: '',
          isAllDay: true,
          start: day,
          end: formatCivilDate(addDays(first, 1)),
          timeZone: store.timeZone(),
          attendees: [],
          recurrence: daily,
        },
      });
      if (saved === undefined) {
        throw new Error('Not saved.');
      }
      return saved;
    }

    function titles(store: CalendarViewStore): ReadonlyArray<string> {
      return store
        .visibleOccurrences()
        .filter((occurrence: CalendarOccurrence): boolean => occurrence.title.startsWith('Stretch'))
        .map((occurrence: CalendarOccurrence): string => occurrence.title);
    }

    function second(store: CalendarViewStore): CalendarOccurrence {
      const occurrence: CalendarOccurrence | undefined = store
        .visibleOccurrences()
        .filter((item: CalendarOccurrence): boolean => item.title === 'Stretch')[1];
      if (occurrence === undefined) {
        throw new Error('No second date.');
      }
      return occurrence;
    }

    it('puts back one deleted date, and deletes it again on redo', async (): Promise<void> => {
      const store: CalendarViewStore = await started();
      const event: CalendarEvent = await series(store);

      expect(
        await store.deleteSeries(
          { eventId: event.id, scope: EditScope.Occurrence, occurrenceStart: second(store).occurrenceStart },
          'Delete Stretch',
        ),
      ).toBe(true);
      expect(titles(store)).toHaveLength(2);

      expect((await store.undo())?.label).toBe('Delete Stretch');
      expect(titles(store)).toHaveLength(3);
      expect((await store.redo())?.label).toBe('Delete Stretch');
      expect(titles(store)).toHaveLength(2);
    });

    it('takes back a change to one date without leaving a changed copy', async (): Promise<void> => {
      const store: CalendarViewStore = await started();
      const event: CalendarEvent = await series(store);
      const date: CalendarOccurrence = second(store);

      await store.changeSeries(
        {
          eventId: event.id,
          scope: EditScope.Occurrence,
          occurrenceStart: date.occurrenceStart,
          draft: {
            calendarId: event.calendarId,
            title: 'Stretch (longer)',
            location: '',
            notes: '',
            onlineMeetingUrl: '',
            isAllDay: true,
            start: date.start,
            end: date.end,
            timeZone: store.timeZone(),
            attendees: [],
          },
        },
        'Change Stretch',
      );
      expect(titles(store)).toContain('Stretch (longer)');

      await store.undo();

      expect(titles(store)).toEqual(['Stretch', 'Stretch', 'Stretch']);
    });

    it('says why a change can’t be undone, and forgets it rather than undoing the one before', async (): Promise<void> => {
      const store: CalendarViewStore = await started();
      await series(store);
      store.refuseUndo('Delete Standup', 'Outlook can’t bring back one deleted date of a series.');

      const entry: CalendarHistoryEntry | undefined = await store.undo();

      expect(entry?.undo.kind).toBe(CalendarStepKind.Refuse);
      expect(entry?.undo.reason).toBe('Outlook can’t bring back one deleted date of a series.');
      expect(store.history.undoLabel).toBeUndefined();
      expect(store.history.redoLabel).toBeUndefined();
    });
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
