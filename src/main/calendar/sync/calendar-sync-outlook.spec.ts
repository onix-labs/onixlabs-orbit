import type { Account } from '@shared/accounts/account';
import { AccountProvider } from '@shared/accounts/account-provider';
import type { CalendarEvent } from '@shared/calendar/models/calendar-event';
import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';
import type { CalendarSummary } from '@shared/calendar/models/calendar-summary';
import { EditScope } from '@shared/calendar/models/edit-scope';
import { RecurrenceFrequency } from '@shared/calendar/models/recurrence-frequency';
import { Weekday } from '@shared/calendar/time/weekday';
import { beforeEach, describe, expect, it } from 'vitest';

import type { HttpRequest } from '../http/http-request';
import type { CalendarProvider } from '../providers/calendar-provider';
import { GraphCalendarProvider } from '../providers/graph/graph-calendar-provider';
import { CalendarTestBed } from '../testing/calendar-test-bed';
import { createTestSync } from '../testing/create-test-sync';
import { draftOf } from '../testing/draft-of';
import { draftOfEvent } from '../testing/draft-of-event';
import { FakeGraphServer } from '../testing/fake-graph-server';
import { testAccounts } from '../testing/test-accounts';
import type { CalendarSync } from './calendar-sync';

const outlook: ReadonlyArray<Account> = testAccounts.slice(0, 1);
const weekly: Record<string, unknown> = {
  pattern: { type: 'weekly', interval: 1, daysOfWeek: ['monday'], firstDayOfWeek: 'monday' },
  range: { type: 'numbered', numberOfOccurrences: 6, startDate: '2026-11-23', recurrenceTimeZone: 'GMT Standard Time' },
};

function bodyOf(request: HttpRequest | undefined): Record<string, unknown> {
  const body: unknown = JSON.parse(request?.body ?? '{}');
  return typeof body === 'object' && body !== null ? Object.fromEntries(Object.entries(body)) : {};
}

describe('CalendarSync with Outlook', (): void => {
  let bed: CalendarTestBed;
  let server: FakeGraphServer;
  let sync: CalendarSync;

  beforeEach(async (): Promise<void> => {
    bed = await new CalendarTestBed(outlook).start();
    server = new FakeGraphServer();
    const provider: GraphCalendarProvider = new GraphCalendarProvider(server, bed.directory, (): string => 'UTC');
    sync = createTestSync(bed, new Map<AccountProvider, CalendarProvider>([[AccountProvider.Microsoft, provider]]));
  });

  function addWeeklySeries(): string {
    return server.add({
      type: 'seriesMaster',
      subject: 'Team sync',
      start: { dateTime: '2026-11-23T10:00:00.0000000', timeZone: 'UTC' },
      end: { dateTime: '2026-11-23T10:30:00.0000000', timeZone: 'UTC' },
      originalStartTimeZone: 'GMT Standard Time',
      recurrence: weekly,
    });
  }

  async function accountCalendar(): Promise<CalendarSummary> {
    const found: CalendarSummary | undefined = (await bed.service.listCalendars()).find(
      (calendar: CalendarSummary): boolean => calendar.accountId !== undefined,
    );
    if (found === undefined) {
      throw new Error('No Outlook calendar.');
    }
    return found;
  }

  async function occurrences(): Promise<ReadonlyArray<CalendarOccurrence>> {
    return bed.service.listOccurrences(Date.parse('2026-11-01T00:00:00Z'), Date.parse('2027-02-01T00:00:00Z'));
  }

  async function occurrenceAt(index: number): Promise<CalendarOccurrence> {
    const found: CalendarOccurrence | undefined = (await occurrences())[index];
    if (found === undefined) {
      throw new Error(`No occurrence ${String(index)}.`);
    }
    return found;
  }

  it('leaves a series repeating when the title of "all events" changes', async (): Promise<void> => {
    const seriesId: string = addWeeklySeries();
    await sync.syncNow();
    const second: CalendarEvent = await bed.service.getEvent((await occurrenceAt(1)).eventId);

    await bed.service.saveEvent({
      eventId: second.id,
      scope: EditScope.Series,
      draft: draftOfEvent(second, { title: 'Team sync (new room)' }),
    });
    await sync.syncNow();

    const patches: ReadonlyArray<HttpRequest> = server.sent('PATCH');
    expect(patches).toHaveLength(1);
    expect(patches[0]?.url).toBe(`https://graph.microsoft.com/v1.0/me/events/${seriesId}`);
    expect(Object.keys(bodyOf(patches[0]))).not.toContain('recurrence');
    expect(server.item(seriesId)?.fields['recurrence']).toEqual(weekly);
    expect(server.occurrencesOf(seriesId)).toHaveLength(6);
    expect((await occurrences()).map((occurrence: CalendarOccurrence): string => occurrence.title)).toEqual(
      Array.from({ length: 6 }, (): string => 'Team sync (new room)'),
    );
  });

  it('sends the repeat of a one-off event only once the user changes it', async (): Promise<void> => {
    const id: string = server.add({
      subject: 'One-off',
      start: { dateTime: '2026-11-25T12:00:00.0000000', timeZone: 'UTC' },
      end: { dateTime: '2026-11-25T13:00:00.0000000', timeZone: 'UTC' },
      originalStartTimeZone: 'GMT Standard Time',
    });
    await sync.syncNow();
    const single: CalendarEvent = await bed.service.getEvent((await occurrenceAt(0)).eventId);

    await bed.service.saveEvent({
      eventId: single.id,
      scope: EditScope.Series,
      draft: draftOfEvent(single, { title: 'Lunch' }),
    });
    await sync.syncNow();
    const renamed: CalendarEvent = await bed.service.getEvent((await occurrenceAt(0)).eventId);
    await bed.service.saveEvent({
      eventId: renamed.id,
      scope: EditScope.Series,
      draft: draftOfEvent(renamed, {
        recurrence: {
          frequency: RecurrenceFrequency.Weekly,
          interval: 1,
          count: 3,
          byDay: [],
          byMonthDay: [],
          byMonth: [],
          bySetPosition: [],
          weekStart: Weekday.Monday,
        },
      }),
    });
    await sync.syncNow();

    const bodies: ReadonlyArray<Record<string, unknown>> = server
      .sent('PATCH')
      .map((request: HttpRequest): Record<string, unknown> => bodyOf(request));
    expect(bodies).toHaveLength(2);
    expect(Object.keys(bodies[0] ?? {})).not.toContain('recurrence');
    expect(bodies[1]?.['recurrence']).toMatchObject({ range: { type: 'numbered', numberOfOccurrences: 3 } });
    expect(server.occurrencesOf(id)).toHaveLength(3);
    expect((await occurrences()).map((occurrence: CalendarOccurrence): string => occurrence.title)).toEqual([
      'Lunch',
      'Lunch',
      'Lunch',
    ]);
  });

  it('sends changes made to a new series while offline once the series reaches the server', async (): Promise<void> => {
    await sync.syncNow();
    const calendar: CalendarSummary = await accountCalendar();
    server.isOffline = true;
    const series: CalendarEvent = await bed.service.saveEvent({
      scope: EditScope.Series,
      draft: draftOf(calendar.id, {
        title: 'Piano',
        start: '2026-11-23T17:00:00.000Z',
        end: '2026-11-23T18:00:00.000Z',
        recurrence: {
          frequency: RecurrenceFrequency.Weekly,
          interval: 1,
          count: 4,
          byDay: [],
          byMonthDay: [],
          byMonth: [],
          bySetPosition: [],
          weekStart: Weekday.Monday,
        },
      }),
    });
    await bed.service.saveEvent({
      eventId: series.id,
      scope: EditScope.Occurrence,
      occurrenceStart: '2026-11-30T17:00:00.000Z',
      draft: draftOfEvent(series, {
        title: 'Piano (exam)',
        start: '2026-11-30T17:00:00.000Z',
        end: '2026-11-30T18:00:00.000Z',
        recurrence: undefined,
      }),
    });
    await bed.service.deleteEvent({
      eventId: series.id,
      scope: EditScope.Occurrence,
      occurrenceStart: '2026-12-07T17:00:00.000Z',
    });
    await sync.syncNow();

    server.isOffline = false;
    await sync.syncNow();

    expect(await bed.outbox.count()).toBe(0);
    expect(
      (await occurrences()).map((occurrence: CalendarOccurrence): string => `${occurrence.start} ${occurrence.title}`),
    ).toEqual([
      '2026-11-23T17:00:00.000Z Piano',
      '2026-11-30T17:00:00.000Z Piano (exam)',
      '2026-12-14T17:00:00.000Z Piano',
    ]);
    expect(
      server.occurrencesOf(server.lastId()).map((item: Record<string, unknown>): unknown => item['subject']),
    ).toEqual(['Piano', 'Piano (exam)', 'Piano']);
  });
});
