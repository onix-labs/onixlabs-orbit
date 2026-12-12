import type { Account } from '@shared/accounts/account';
import { AccountCapability } from '@shared/accounts/account-capability';
import type { AccountId } from '@shared/accounts/account-id';
import { AccountProvider } from '@shared/accounts/account-provider';
import { isAccountId } from '@shared/accounts/is-account-id';
import { CalendarColor } from '@shared/calendar/models/calendar-color';
import type { CalendarEvent } from '@shared/calendar/models/calendar-event';
import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';
import type { CalendarSummary } from '@shared/calendar/models/calendar-summary';
import { EditScope } from '@shared/calendar/models/edit-scope';
import { RecurrenceFrequency } from '@shared/calendar/models/recurrence-frequency';
import type { RecurrenceRule } from '@shared/calendar/models/recurrence-rule';
import { Weekday } from '@shared/calendar/time/weekday';
import { formatRecurrenceRule } from '@shared/calendar/recurrence/format-recurrence-rule';
import { parseRecurrenceRule } from '@shared/calendar/recurrence/parse-recurrence-rule';
import { beforeEach, describe, expect, it } from 'vitest';

import type { HttpRequest } from '../http/http-request';
import type { CalendarProvider } from '../providers/calendar-provider';
import { GoogleCalendarProvider } from '../providers/google/google-calendar-provider';
import { CalendarTestBed } from '../testing/calendar-test-bed';
import { createTestSync } from '../testing/create-test-sync';
import { customPatterns } from '../testing/custom-patterns';
import { draftOf } from '../testing/draft-of';
import { draftOfEvent } from '../testing/draft-of-event';
import { FakeGoogleServer } from '../testing/fake-google-server';
import type { CalendarSync } from './calendar-sync';

function accountId(value: string): AccountId {
  if (!isAccountId(value)) {
    throw new Error(value);
  }
  return value;
}

const google: Account = {
  id: accountId('account-gmail'),
  provider: AccountProvider.Google,
  email: 'ada@gmail.example',
  displayName: 'Ada',
  capabilities: [AccountCapability.Mail, AccountCapability.Calendar],
};
const weekly: RecurrenceRule = {
  frequency: RecurrenceFrequency.Weekly,
  interval: 1,
  count: 4,
  byDay: [],
  byMonthDay: [],
  byMonth: [],
  bySetPosition: [],
  weekStart: Weekday.Monday,
};

function bodyOf(request: HttpRequest | undefined): Record<string, unknown> {
  const body: unknown = JSON.parse(request?.body ?? '{}');
  return typeof body === 'object' && body !== null ? Object.fromEntries(Object.entries(body)) : {};
}

describe('CalendarSync with Google', (): void => {
  let bed: CalendarTestBed;
  let server: FakeGoogleServer;
  let sync: CalendarSync;

  beforeEach(async (): Promise<void> => {
    bed = await new CalendarTestBed([google]).start();
    server = new FakeGoogleServer();
    const provider: GoogleCalendarProvider = new GoogleCalendarProvider(
      server,
      bed.directory,
      (): string => 'Europe/London',
      async (): Promise<void> => Promise.resolve(),
      (): number => bed.clock.now(),
    );
    sync = createTestSync(bed, new Map<AccountProvider, CalendarProvider>([[AccountProvider.Google, provider]]));
  });

  async function occurrences(): Promise<ReadonlyArray<CalendarOccurrence>> {
    return bed.service.listOccurrences(Date.parse('2026-11-01T00:00:00Z'), Date.parse('2027-02-01T00:00:00Z'));
  }

  async function googleCalendar(): Promise<CalendarSummary> {
    const found: CalendarSummary | undefined = (await bed.service.listCalendars()).find(
      (calendar: CalendarSummary): boolean => calendar.accountId === google.id,
    );
    if (found === undefined) {
      throw new Error('No Google calendar.');
    }
    return found;
  }

  function starts(list: ReadonlyArray<CalendarOccurrence>): ReadonlyArray<string> {
    return list.map((occurrence: CalendarOccurrence): string => occurrence.start);
  }

  it('shows a new weekly event once a week, before and after the next check', async (): Promise<void> => {
    await sync.syncNow();
    const calendar: CalendarSummary = await googleCalendar();
    await bed.service.saveEvent({
      scope: EditScope.Series,
      draft: draftOf(calendar.id, {
        title: 'Piano',
        start: '2026-11-23T17:00:00.000Z',
        end: '2026-11-23T18:00:00.000Z',
        recurrence: weekly,
      }),
    });
    const expected: ReadonlyArray<string> = [
      '2026-11-23T17:00:00.000Z',
      '2026-11-30T17:00:00.000Z',
      '2026-12-07T17:00:00.000Z',
      '2026-12-14T17:00:00.000Z',
    ];
    expect(starts(await occurrences())).toEqual(expected);

    await sync.syncNow();
    expect(server.sent('GET').some((request: HttpRequest): boolean => request.url.includes('syncToken='))).toBe(true);
    expect(starts(await occurrences())).toEqual(expected);

    await sync.syncNow();
    expect(starts(await occurrences())).toEqual(expected);
    expect(
      new Set<string>((await occurrences()).map((occurrence: CalendarOccurrence): string => occurrence.uid)).size,
    ).toBe(1);
  });

  it('makes a Meet call for a new event with the switch on, and shows its link', async (): Promise<void> => {
    await sync.syncNow();
    const calendar: CalendarSummary = await googleCalendar();
    const event: CalendarEvent = await bed.service.saveEvent({
      scope: EditScope.Series,
      draft: draftOf(calendar.id, { title: 'Design review', addVideoCall: true }),
    });
    expect(event.onlineMeetingUrl).toBe('');

    await sync.syncNow();

    const link: string = (await bed.service.getEvent(event.id)).onlineMeetingUrl;
    expect(link).toMatch(/^https:\/\/meet\.google\.com\//);
    expect((await occurrences())[0]?.onlineMeetingUrl).toBe(link);
  });

  it('leaves a series repeating when the title of "all events" changes', async (): Promise<void> => {
    const seriesId: string = server.add({
      summary: 'Team sync',
      start: { dateTime: '2026-11-23T10:00:00Z', timeZone: 'Europe/London' },
      end: { dateTime: '2026-11-23T10:30:00Z', timeZone: 'Europe/London' },
      organizer: { email: 'ada@gmail.example', self: true },
      recurrence: ['RRULE:FREQ=WEEKLY;COUNT=6'],
    });
    await sync.syncNow();
    const second: CalendarOccurrence | undefined = (await occurrences())[1];
    const event: CalendarEvent = await bed.service.getEvent(second?.eventId ?? bed.ids.eventId());

    await bed.service.saveEvent({
      eventId: event.id,
      scope: EditScope.Series,
      draft: draftOfEvent(event, { title: 'Team sync (new room)' }),
    });
    await sync.syncNow();

    const patches: ReadonlyArray<HttpRequest> = server.sent('PATCH');
    expect(patches).toHaveLength(1);
    expect(patches[0]?.url).toContain(`/events/${seriesId}?`);
    expect(Object.keys(bodyOf(patches[0]))).not.toContain('recurrence');
    expect(server.item(seriesId)?.fields['recurrence']).toEqual(['RRULE:FREQ=WEEKLY;COUNT=6']);
    expect(server.instancesOf(seriesId)).toHaveLength(6);
    expect((await occurrences()).map((occurrence: CalendarOccurrence): string => occurrence.title)).toEqual(
      Array.from({ length: 6 }, (): string => 'Team sync (new room)'),
    );
  });

  it('sends changes made to a new series while offline once the series reaches the server', async (): Promise<void> => {
    await sync.syncNow();
    const calendar: CalendarSummary = await googleCalendar();
    server.isOffline = true;
    const series: CalendarEvent = await bed.service.saveEvent({
      scope: EditScope.Series,
      draft: draftOf(calendar.id, {
        title: 'Piano',
        start: '2026-11-23T17:00:00.000Z',
        end: '2026-11-23T18:00:00.000Z',
        recurrence: weekly,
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
      server.instancesOf(server.lastId()).map((item: Record<string, unknown>): unknown => item['summary']),
    ).toEqual(['Piano', 'Piano (exam)', 'Piano']);
  });

  it('shows notes Google keeps as HTML as plain text, never as markup', async (): Promise<void> => {
    server.add({
      summary: 'Review',
      description: '<b>Agenda</b><br>See <a href="https://example.com/doc">the doc</a><script>alert(1)</script>',
      start: { dateTime: '2026-11-24T10:00:00Z', timeZone: 'Europe/London' },
      end: { dateTime: '2026-11-24T11:00:00Z', timeZone: 'Europe/London' },
      organizer: { email: 'ada@gmail.example', self: true },
    });

    await sync.syncNow();

    const [occurrence] = await occurrences();
    const event: CalendarEvent = await bed.service.getEvent(occurrence?.eventId ?? bed.ids.eventId());
    expect(event.notes).toBe('Agenda\nSee the doc (https://example.com/doc)');
  });

  it.each(customPatterns)(
    'makes a series repeating %s and reads the same repeat back',
    async (text: string): Promise<void> => {
      await sync.syncNow();
      const calendar: CalendarSummary = await googleCalendar();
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
    const seriesId: string = server.add({
      summary: 'Team sync',
      start: { dateTime: '2026-11-23T10:00:00Z', timeZone: 'Europe/London' },
      end: { dateTime: '2026-11-23T10:30:00Z', timeZone: 'Europe/London' },
      organizer: { email: 'ada@gmail.example', self: true },
      recurrence: ['RRULE:FREQ=WEEKLY;COUNT=6'],
    });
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

    expect(server.instancesOf(seriesId).length === 2).toBe(true);
    expect(
      (await occurrences()).map((occurrence: CalendarOccurrence): string => `${occurrence.start} ${occurrence.title}`),
    ).toEqual([
      '2026-11-23T10:00:00.000Z Team sync',
      '2026-11-30T10:00:00.000Z Team sync',
      '2026-12-07T11:00:00.000Z Team sync (new time)',
      '2026-12-14T11:00:00.000Z Team sync (new time)',
    ]);
  });

  it('keeps the formatted notes, colour and both reminders Google has when only the title changes', async (): Promise<void> => {
    const id: string = server.add({
      summary: 'Dentist',
      description: '<b>Bring</b> the form',
      colorId: '5',
      visibility: 'private',
      start: { dateTime: '2026-11-24T10:00:00Z', timeZone: 'Europe/London' },
      end: { dateTime: '2026-11-24T11:00:00Z', timeZone: 'Europe/London' },
      organizer: { email: 'ada@gmail.example', self: true },
      reminders: {
        useDefault: false,
        overrides: [
          { method: 'popup', minutes: 10 },
          { method: 'email', minutes: 1440 },
        ],
      },
    });
    await sync.syncNow();
    const [occurrence] = await occurrences();
    const event: CalendarEvent = await bed.service.getEvent(occurrence?.eventId ?? bed.ids.eventId());

    await bed.service.saveEvent({
      eventId: event.id,
      scope: EditScope.Series,
      draft: draftOfEvent(event, { title: 'Dentist (check-up)' }),
    });
    await sync.syncNow();

    expect(
      server.sent('PATCH').map((request: HttpRequest): ReadonlyArray<string> => Object.keys(bodyOf(request))),
    ).toEqual([['summary']]);
    expect(server.item(id)?.fields).toMatchObject({
      summary: 'Dentist (check-up)',
      description: '<b>Bring</b> the form',
      colorId: '5',
      visibility: 'private',
      reminders: {
        useDefault: false,
        overrides: [
          { method: 'popup', minutes: 10 },
          { method: 'email', minutes: 1440 },
        ],
      },
    });
  });
  it('sends every pop-up reminder set in Orbit and keeps the email one Google has', async (): Promise<void> => {
    const id: string = server.add({
      summary: 'Flight',
      start: { dateTime: '2026-11-24T10:00:00Z', timeZone: 'Europe/London' },
      end: { dateTime: '2026-11-24T11:00:00Z', timeZone: 'Europe/London' },
      organizer: { email: 'ada@gmail.example', self: true },
      reminders: {
        useDefault: false,
        overrides: [
          { method: 'popup', minutes: 10 },
          { method: 'email', minutes: 2880 },
        ],
      },
    });
    await sync.syncNow();
    const [occurrence] = await occurrences();
    const event: CalendarEvent = await bed.service.getEvent(occurrence?.eventId ?? bed.ids.eventId());
    expect(event).toMatchObject({ reminderMinutes: 10 });

    await bed.service.saveEvent({
      eventId: event.id,
      scope: EditScope.Series,
      draft: draftOfEvent(event, { reminderMinutes: 1440, moreReminderMinutes: [10] }),
    });
    await sync.syncNow();

    expect(
      server.sent('PATCH').map((request: HttpRequest): ReadonlyArray<string> => Object.keys(bodyOf(request))),
    ).toEqual([['reminders']]);
    expect(server.item(id)?.fields).toMatchObject({
      reminders: {
        useDefault: false,
        overrides: [
          { method: 'popup', minutes: 1440 },
          { method: 'popup', minutes: 10 },
          { method: 'email', minutes: 2880 },
        ],
      },
    });
    const [again] = await occurrences();
    expect(await bed.service.getEvent(again?.eventId ?? bed.ids.eventId())).toMatchObject({
      reminderMinutes: 1440,
      moreReminderMinutes: [10],
    });
  });
  it('reads an event’s own colour and sends only it when the user changes it', async (): Promise<void> => {
    const id: string = server.add({
      summary: 'Gym',
      colorId: '5',
      start: { dateTime: '2026-11-24T10:00:00Z', timeZone: 'Europe/London' },
      end: { dateTime: '2026-11-24T11:00:00Z', timeZone: 'Europe/London' },
      organizer: { email: 'ada@gmail.example', self: true },
    });
    await sync.syncNow();
    const [occurrence] = await occurrences();
    expect(occurrence?.color).toBe(CalendarColor.Amber);
    const event: CalendarEvent = await bed.service.getEvent(occurrence?.eventId ?? bed.ids.eventId());

    await bed.service.saveEvent({
      eventId: event.id,
      scope: EditScope.Series,
      draft: draftOfEvent(event, { color: CalendarColor.Violet }),
    });
    await sync.syncNow();

    expect(bodyOf(server.sent('PATCH')[0])).toEqual({ colorId: '3' });
    expect(server.item(id)?.fields).toMatchObject({ summary: 'Gym', colorId: '3' });
  });
  it('reads a flight ending in another zone and sends each end with its own zone', async (): Promise<void> => {
    server.add({
      summary: 'Flight to New York',
      start: { dateTime: '2026-11-26T10:00:00Z', timeZone: 'Europe/London' },
      end: { dateTime: '2026-11-26T18:00:00Z', timeZone: 'America/New_York' },
      organizer: { email: 'ada@gmail.example', self: true },
    });
    await sync.syncNow();
    const [occurrence] = await occurrences();
    const event: CalendarEvent = await bed.service.getEvent(occurrence?.eventId ?? bed.ids.eventId());
    expect(event).toMatchObject({ timeZone: 'Europe/London', endTimeZone: 'America/New_York' });

    await bed.service.saveEvent({
      eventId: event.id,
      scope: EditScope.Series,
      draft: draftOfEvent(event, { endTimeZone: 'America/Chicago' }),
    });
    await sync.syncNow();

    expect(bodyOf(server.sent('PATCH')[0])).toMatchObject({
      start: { timeZone: 'Europe/London' },
      end: { dateTime: '2026-11-26T18:00:00.000Z', timeZone: 'America/Chicago' },
    });
  });
  it('reads formatted notes and sends the formatted notes the user writes', async (): Promise<void> => {
    server.add({
      summary: 'Planning',
      description: '<b>Agenda</b>: see <a href="https://example.com/plan">the plan</a>',
      start: { dateTime: '2026-11-24T10:00:00Z', timeZone: 'Europe/London' },
      end: { dateTime: '2026-11-24T11:00:00Z', timeZone: 'Europe/London' },
      organizer: { email: 'ada@gmail.example', self: true },
    });
    await sync.syncNow();
    const [occurrence] = await occurrences();
    const event: CalendarEvent = await bed.service.getEvent(occurrence?.eventId ?? bed.ids.eventId());
    expect(event).toMatchObject({
      notes: 'Agenda: see the plan (https://example.com/plan)',
      notesHtml: '<b>Agenda</b>: see <a href="https://example.com/plan">the plan</a>',
    });

    await bed.service.saveEvent({
      eventId: event.id,
      scope: EditScope.Series,
      draft: draftOfEvent(event, { notes: 'Agenda', notesHtml: '<p><i>Agenda</i></p>' }),
    });
    await sync.syncNow();

    expect(bodyOf(server.sent('PATCH')[0])).toEqual({ description: '<p><i>Agenda</i></p>' });
  });
  it('lists Google’s Drive attachments as links to open in the browser, and keeps them on edit', async (): Promise<void> => {
    const id: string = server.add({
      summary: 'Review',
      start: { dateTime: '2026-11-24T10:00:00Z', timeZone: 'Europe/London' },
      end: { dateTime: '2026-11-24T11:00:00Z', timeZone: 'Europe/London' },
      organizer: { email: 'ada@gmail.example', self: true },
      attachments: [
        {
          fileUrl: 'https://drive.google.com/file/d/abc',
          title: 'Plan.docx',
          mimeType: 'application/msword',
          fileId: 'abc',
        },
        { fileUrl: 'javascript:alert(1)', title: 'Bad' },
      ],
    });
    await sync.syncNow();
    const [occurrence] = await occurrences();
    const event: CalendarEvent = await bed.service.getEvent(occurrence?.eventId ?? bed.ids.eventId());
    expect(await sync.listAttachments(event.id)).toEqual([
      {
        id: 'abc',
        name: 'Plan.docx',
        contentType: 'application/msword',
        size: 0,
        url: 'https://drive.google.com/file/d/abc',
      },
    ]);

    await bed.service.saveEvent({
      eventId: event.id,
      scope: EditScope.Series,
      draft: draftOfEvent(event, { title: 'Review (final)' }),
    });
    await sync.syncNow();
    expect(Object.keys(bodyOf(server.sent('PATCH')[0]))).toEqual(['summary']);
    expect(server.item(id)?.fields['attachments']).toHaveLength(2);
  });
});
