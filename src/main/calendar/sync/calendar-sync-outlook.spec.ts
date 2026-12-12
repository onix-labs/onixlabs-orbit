import type { Account } from '@shared/accounts/account';
import { AccountProvider } from '@shared/accounts/account-provider';
import type { CalendarEvent } from '@shared/calendar/models/calendar-event';
import type { EventAttachment } from '@shared/calendar/models/event-attachment';
import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';
import type { CalendarSummary } from '@shared/calendar/models/calendar-summary';
import { EditScope } from '@shared/calendar/models/edit-scope';
import { RecurrenceFrequency } from '@shared/calendar/models/recurrence-frequency';
import { ShowAs } from '@shared/calendar/models/show-as';
import type { FreeSlot } from '@shared/calendar/requests/free-slot';
import { Weekday } from '@shared/calendar/time/weekday';
import type { RecurrenceRule } from '@shared/calendar/models/recurrence-rule';
import { formatRecurrenceRule } from '@shared/calendar/recurrence/format-recurrence-rule';
import { parseRecurrenceRule } from '@shared/calendar/recurrence/parse-recurrence-rule';
import { calendarGetSeriesRuleContract } from '@shared/ipc/contracts/calendar-get-series-rule-contract';
import { beforeEach, describe, expect, it } from 'vitest';

import type { HttpRequest } from '../http/http-request';
import type { CalendarProvider } from '../providers/calendar-provider';
import { GraphCalendarProvider } from '../providers/graph/graph-calendar-provider';
import { CalendarTestBed } from '../testing/calendar-test-bed';
import type { CalendarRecord } from '../storage/calendar-record';
import { createTestSync } from '../testing/create-test-sync';
import { customPatterns } from '../testing/custom-patterns';
import { draftOf } from '../testing/draft-of';
import { draftOfEvent } from '../testing/draft-of-event';
import type { FakeGraphItem } from '../testing/fake-graph-item';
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

  it('makes a Teams call for a new event with the switch on, and shows its link', async (): Promise<void> => {
    await sync.syncNow();
    const calendar: CalendarSummary = await accountCalendar();
    const event: CalendarEvent = await bed.service.saveEvent({
      scope: EditScope.Series,
      draft: draftOf(calendar.id, { title: 'Design review', addVideoCall: true }),
    });

    await sync.syncNow();

    expect(bodyOf(server.sent('POST')[0])).toMatchObject({ isOnlineMeeting: true });
    const link: string = (await bed.service.getEvent(event.id)).onlineMeetingUrl;
    expect(link).toMatch(/^https:\/\/teams\.microsoft\.com\/l\/meetup-join\//);
    expect((await occurrences())[0]?.onlineMeetingUrl).toBe(link);
  });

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

  it.each(customPatterns)(
    'makes a series repeating %s and reads the same repeat back',
    async (text: string): Promise<void> => {
      await sync.syncNow();
      const calendar: CalendarSummary = await accountCalendar();
      const rule: RecurrenceRule | undefined = parseRecurrenceRule(text, false, 'Europe/London');
      await bed.service.saveEvent({
        scope: EditScope.Series,
        draft: draftOf(calendar.id, {
          title: 'Pattern',
          start: '2026-11-24T10:00:00.000Z',
          end: '2026-11-24T11:00:00.000Z',
          recurrence: rule,
        }),
      });
      await sync.syncNow();
      const [occurrence] = await occurrences();

      const read: RecurrenceRule | undefined = await sync.fetchSeriesRule(occurrence?.eventId ?? bed.ids.eventId());

      expect(read === undefined ? undefined : formatRecurrenceRule(read)).toBe(text);
    },
  );

  it('changes "this and following" of a series, ending the old one and starting a new one', async (): Promise<void> => {
    const seriesId: string = addWeeklySeries();
    await sync.syncNow();
    const third: CalendarOccurrence | undefined = (await occurrences())[2];
    const event: CalendarEvent = await bed.service.getEvent(third?.eventId ?? bed.ids.eventId());
    const rule: RecurrenceRule | undefined = await sync.fetchSeriesRule(event.id);

    await bed.service.saveEvent({
      eventId: event.id,
      scope: EditScope.Following,
      occurrenceStart: third?.start,
      draft: draftOfEvent(event, {
        title: 'Team sync (new time)',
        start: '2026-12-07T11:00:00.000Z',
        end: '2026-12-07T11:30:00.000Z',
        recurrence: rule === undefined ? undefined : { ...rule, count: 2 },
      }),
    });
    await sync.syncNow();

    expect(server.occurrencesOf(seriesId).length === 2).toBe(true);
    expect(
      (await occurrences()).map((occurrence: CalendarOccurrence): string => `${occurrence.start} ${occurrence.title}`),
    ).toEqual([
      '2026-11-23T10:00:00.000Z Team sync',
      '2026-11-30T10:00:00.000Z Team sync',
      '2026-12-07T11:00:00.000Z Team sync (new time)',
      '2026-12-14T11:00:00.000Z Team sync (new time)',
    ]);
  });

  it('asks the account for a repeat only for its own occurrences, and checks what comes back', async (): Promise<void> => {
    const local: CalendarRecord = await bed.service.ensureLocalCalendar();
    const own: CalendarEvent = await bed.service.saveEvent({ scope: EditScope.Series, draft: draftOf(local.id) });
    const seriesId: string = addWeeklySeries();
    await sync.syncNow();
    const sent: number = server.requests.length;

    expect(await sync.fetchSeriesRule(own.id)).toBeUndefined();
    expect(server.requests).toHaveLength(sent);

    const [occurrence] = await occurrences();
    const item: FakeGraphItem | undefined = server.item(seriesId);
    if (item === undefined) {
      throw new Error('No series.');
    }
    Object.assign(item, {
      fields: {
        ...item.fields,
        recurrence: { pattern: { type: 'weekly', interval: 100_000 }, range: { type: 'noEnd' } },
      },
    });
    expect(await sync.fetchSeriesRule(occurrence?.eventId ?? bed.ids.eventId())).toBeUndefined();
    expect(
      calendarGetSeriesRuleContract.request.safeParse({ eventId: own.id, url: 'https://evil.example' }).success,
    ).toBe(false);
  });

  it('fetches a month two years back when the user goes there, and keeps it', async (): Promise<void> => {
    server.add({
      subject: 'Last spring’s appointment',
      start: { dateTime: '2024-11-12T09:00:00.0000000', timeZone: 'UTC' },
      end: { dateTime: '2024-11-12T10:00:00.0000000', timeZone: 'UTC' },
    });
    await sync.syncNow();
    const month: readonly [number, number] = [Date.parse('2024-11-01T00:00:00Z'), Date.parse('2024-12-01T00:00:00Z')];
    expect(await bed.service.listOccurrences(...month)).toEqual([]);

    await sync.ensureRange({ start: month[0], end: month[1] });

    expect(
      (await bed.service.listOccurrences(...month)).map((occurrence: CalendarOccurrence): string => occurrence.title),
    ).toEqual(['Last spring’s appointment']);
    const asked: number = server.requests.length;
    await sync.ensureRange({ start: month[0], end: month[1] });
    expect(server.requests).toHaveLength(asked);
    await sync.syncNow();
    expect(await bed.service.listOccurrences(...month)).toHaveLength(1);
  });

  it('asks Microsoft only for what changed: one small request for one changed event', async (): Promise<void> => {
    const lunch: string = server.add({
      subject: 'Lunch',
      start: { dateTime: '2026-11-25T12:00:00.0000000', timeZone: 'UTC' },
      end: { dateTime: '2026-11-25T13:00:00.0000000', timeZone: 'UTC' },
    });
    const dinner: string = server.add({
      subject: 'Dinner',
      start: { dateTime: '2026-11-26T19:00:00.0000000', timeZone: 'UTC' },
      end: { dateTime: '2026-11-26T21:00:00.0000000', timeZone: 'UTC' },
    });
    await sync.syncNow();
    const before: number = server.requests.length;

    server.change(lunch, { subject: 'Lunch with Sam' });
    server.delete(dinner);
    await sync.syncNow();

    const events: ReadonlyArray<HttpRequest> = server.requests
      .slice(before)
      .filter((request: HttpRequest): boolean => request.url.includes('/calendarView'));
    expect(events).toHaveLength(1);
    expect(events[0]?.url).toMatch(/deltatoken=/);
    expect((await occurrences()).map((occurrence: CalendarOccurrence): string => occurrence.title)).toEqual([
      'Lunch with Sam',
    ]);
  });

  it('keeps the categories, sensitivity and reminder Outlook has when only the title changes', async (): Promise<void> => {
    const id: string = server.add({
      subject: 'Board meeting',
      body: { contentType: 'html', content: '<p><b>Agenda</b></p>' },
      start: { dateTime: '2026-11-25T14:00:00.0000000', timeZone: 'UTC' },
      end: { dateTime: '2026-11-25T15:00:00.0000000', timeZone: 'UTC' },
      location: { displayName: 'Room 4', address: { street: '1 High Street' } },
      categories: ['Red category', 'Board'],
      sensitivity: 'private',
      showAs: 'busy',
      isReminderOn: true,
      reminderMinutesBeforeStart: 1440,
    });
    await sync.syncNow();
    const [occurrence] = await occurrences();
    const event: CalendarEvent = await bed.service.getEvent(occurrence?.eventId ?? bed.ids.eventId());

    await bed.service.saveEvent({
      eventId: event.id,
      scope: EditScope.Series,
      draft: draftOfEvent(event, { title: 'Board meeting (moved room)' }),
    });
    await sync.syncNow();

    expect(
      server.sent('PATCH').map((request: HttpRequest): ReadonlyArray<string> => Object.keys(bodyOf(request))),
    ).toEqual([['subject']]);
    expect(server.item(id)?.fields).toMatchObject({
      subject: 'Board meeting (moved room)',
      body: { contentType: 'html', content: '<p><b>Agenda</b></p>' },
      location: { displayName: 'Room 4', address: { street: '1 High Street' } },
      categories: ['Red category', 'Board'],
      sensitivity: 'private',
      showAs: 'busy',
      isReminderOn: true,
      reminderMinutesBeforeStart: 1440,
    });
  });

  it('reads and writes whether an event shows as free or away, and whether it is private', async (): Promise<void> => {
    const id: string = server.add({
      subject: 'Holiday',
      start: { dateTime: '2026-11-25T09:00:00.0000000', timeZone: 'UTC' },
      end: { dateTime: '2026-11-25T17:00:00.0000000', timeZone: 'UTC' },
      showAs: 'oof',
      sensitivity: 'private',
    });
    await sync.syncNow();
    const [occurrence] = await occurrences();
    const event: CalendarEvent = await bed.service.getEvent(occurrence?.eventId ?? bed.ids.eventId());
    expect(event).toMatchObject({ showAs: ShowAs.Away, isPrivate: true });

    await bed.service.saveEvent({
      eventId: event.id,
      scope: EditScope.Series,
      draft: draftOfEvent(event, { showAs: ShowAs.Free, isPrivate: false }),
    });
    await sync.syncNow();

    expect(bodyOf(server.sent('PATCH')[0])).toEqual({ showAs: 'free', sensitivity: 'normal' });
    expect(server.item(id)?.fields).toMatchObject({ showAs: 'free', sensitivity: 'normal' });
    const slots: ReadonlyArray<FreeSlot> = await bed.service.findFreeTime({
      start: '2026-11-25T09:00:00.000Z',
      end: '2026-11-25T17:00:00.000Z',
      durationMinutes: 60,
      workingHoursOnly: false,
    });
    expect(slots[0]?.start).toBe('2026-11-25T09:00:00.000Z');
  });

  it('reads an event’s categories and sends only them when the user changes them', async (): Promise<void> => {
    const id: string = server.add({
      subject: 'Board meeting',
      start: { dateTime: '2026-11-25T14:00:00.0000000', timeZone: 'UTC' },
      end: { dateTime: '2026-11-25T15:00:00.0000000', timeZone: 'UTC' },
      categories: ['Red category', 'Board'],
      sensitivity: 'private',
      isReminderOn: true,
      reminderMinutesBeforeStart: 15,
    });
    await sync.syncNow();
    const [occurrence] = await occurrences();
    expect(occurrence?.categories).toEqual(['Red category', 'Board']);
    const event: CalendarEvent = await bed.service.getEvent(occurrence?.eventId ?? bed.ids.eventId());

    await bed.service.saveEvent({
      eventId: event.id,
      scope: EditScope.Series,
      draft: draftOfEvent(event, { categories: ['Board', 'Travel'] }),
    });
    await sync.syncNow();

    expect(bodyOf(server.sent('PATCH')[0])).toEqual({ categories: ['Board', 'Travel'] });
    expect(server.item(id)?.fields).toMatchObject({
      categories: ['Board', 'Travel'],
      sensitivity: 'private',
      reminderMinutesBeforeStart: 15,
    });
  });
  it('reads a flight ending in another zone and writes its end on that zone’s clock', async (): Promise<void> => {
    server.add({
      subject: 'Flight to New York',
      start: { dateTime: '2026-11-26T10:00:00.0000000', timeZone: 'UTC' },
      end: { dateTime: '2026-11-26T18:00:00.0000000', timeZone: 'UTC' },
      originalStartTimeZone: 'GMT Standard Time',
      originalEndTimeZone: 'Eastern Standard Time',
    });
    await sync.syncNow();
    const [occurrence] = await occurrences();
    const event: CalendarEvent = await bed.service.getEvent(occurrence?.eventId ?? bed.ids.eventId());
    expect(event).toMatchObject({ timeZone: 'Europe/London', endTimeZone: 'America/New_York' });

    await bed.service.saveEvent({
      eventId: event.id,
      scope: EditScope.Series,
      draft: draftOfEvent(event, { end: '2026-11-26T19:00:00.000Z' }),
    });
    await sync.syncNow();

    expect(bodyOf(server.sent('PATCH')[0])).toMatchObject({
      start: { dateTime: '2026-11-26T10:00:00', timeZone: 'GMT Standard Time' },
      end: { dateTime: '2026-11-26T14:00:00', timeZone: 'Eastern Standard Time' },
    });
  });
  it('reads formatted notes as HTML, and writes formatted notes as HTML', async (): Promise<void> => {
    server.add({
      subject: 'Board meeting',
      body: { contentType: 'html', content: '<html><body><p><b>Agenda</b></p></body></html>' },
      start: { dateTime: '2026-11-25T14:00:00.0000000', timeZone: 'UTC' },
      end: { dateTime: '2026-11-25T15:00:00.0000000', timeZone: 'UTC' },
    });
    server.add({
      subject: 'Lunch',
      body: { contentType: 'html', content: '<html><body><p>Just lunch</p></body></html>' },
      start: { dateTime: '2026-11-26T12:00:00.0000000', timeZone: 'UTC' },
      end: { dateTime: '2026-11-26T13:00:00.0000000', timeZone: 'UTC' },
    });
    await sync.syncNow();
    const [board, lunch] = await occurrences();
    const event: CalendarEvent = await bed.service.getEvent(board?.eventId ?? bed.ids.eventId());
    expect(event).toMatchObject({ notes: 'Agenda', notesHtml: '<html><body><p><b>Agenda</b></p></body></html>' });
    const plain: CalendarEvent = await bed.service.getEvent(lunch?.eventId ?? bed.ids.eventId());
    expect(plain.notes).toBe('Just lunch');
    expect(plain.notesHtml).toBeUndefined();

    await bed.service.saveEvent({
      eventId: event.id,
      scope: EditScope.Series,
      draft: draftOfEvent(event, { notes: 'Agenda and minutes', notesHtml: '<p><b>Agenda</b> and minutes</p>' }),
    });
    await sync.syncNow();

    expect(bodyOf(server.sent('PATCH')[0])).toEqual({
      body: { contentType: 'html', content: '<p><b>Agenda</b> and minutes</p>' },
    });
  });
  it('lists the files Outlook keeps with an event and fetches one, and an edit leaves them', async (): Promise<void> => {
    const id: string = server.add({
      subject: 'Board meeting',
      start: { dateTime: '2026-11-25T14:00:00.0000000', timeZone: 'UTC' },
      end: { dateTime: '2026-11-25T15:00:00.0000000', timeZone: 'UTC' },
    });
    server.attach(id, {
      name: 'Agenda.pdf',
      contentType: 'application/pdf',
      size: 8,
      contentBytes: Buffer.from('%PDF-1.7').toString('base64'),
    });
    server.attach(id, { name: 'logo.png', contentType: 'image/png', size: 4, isInline: true, contentBytes: 'AAAA' });
    await sync.syncNow();
    const [occurrence] = await occurrences();
    const event: CalendarEvent = await bed.service.getEvent(occurrence?.eventId ?? bed.ids.eventId());
    expect(event.hasAttachments).toBe(true);

    const listed: ReadonlyArray<EventAttachment> = await sync.listAttachments(event.id);
    expect(listed).toEqual([{ id: 'ATT-1', name: 'Agenda.pdf', contentType: 'application/pdf', size: 8 }]);
    const bytes: Uint8Array | undefined = await sync.fetchAttachment(event.id, 'ATT-1');
    expect(new TextDecoder().decode(bytes)).toBe('%PDF-1.7');

    await bed.service.saveEvent({
      eventId: event.id,
      scope: EditScope.Series,
      draft: draftOfEvent(event, { title: 'Board meeting (moved)' }),
    });
    await sync.syncNow();
    expect(Object.keys(bodyOf(server.sent('PATCH')[0]))).toEqual(['subject']);
    expect(await sync.listAttachments(event.id)).toHaveLength(1);
  });
});
