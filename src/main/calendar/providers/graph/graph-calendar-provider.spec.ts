import type { Account } from '@shared/accounts/account';
import { CalendarColor } from '@shared/calendar/models/calendar-color';
import type { CalendarEvent } from '@shared/calendar/models/calendar-event';
import { CalendarSourceKind } from '@shared/calendar/models/calendar-source-kind';
import { EditScope } from '@shared/calendar/models/edit-scope';
import { InvitationResponse } from '@shared/calendar/models/invitation-response';
import { RecurrenceFrequency } from '@shared/calendar/models/recurrence-frequency';
import { ResponseStatus } from '@shared/calendar/models/response-status';
import { Weekday } from '@shared/calendar/time/weekday';
import { isCalendarEventId } from '@shared/calendar/models/is-calendar-event-id';
import { describe, expect, it } from 'vitest';

import { CalendarConflictError } from '../../http/calendar-conflict-error';
import type { HttpRequest } from '../../http/http-request';
import type { HttpResponse } from '../../http/http-response';
import type { CalendarRecord } from '../../storage/calendar-record';
import { SyncState } from '../../storage/sync-state';
import { IdSource } from '../../support/id-source';
import { FakeAccountDirectory } from '../../testing/fake-account-directory';
import { ScriptedHttpClient } from '../../testing/scripted-http-client';
import { testAccounts } from '../../testing/test-accounts';
import type { RemoteFetchResult } from '../remote-fetch-result';
import type { RemoteWriteResult } from '../remote-write-result';
import { GraphCalendarProvider } from './graph-calendar-provider';

function outlookAccount(): Account {
  const found: Account | undefined = testAccounts[0];
  if (found === undefined) {
    throw new Error('No Outlook account.');
  }
  return found;
}

const account: Account = outlookAccount();
const ids: IdSource = new IdSource();
const calendar: CalendarRecord = {
  id: ids.calendarId(),
  source: CalendarSourceKind.Microsoft,
  accountId: account.id,
  remoteId: 'AAMkCal=',
  name: 'Calendar',
  color: CalendarColor.Blue,
  isVisible: true,
  isReadOnly: false,
  sortOrder: 0,
};

function json(status: number, body: unknown, headers: Record<string, string> = {}): HttpResponse {
  return { status, headers, body: JSON.stringify(body) };
}

function graphEvent(id: string, extra: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id,
    '@odata.etag': `W/"${id}-1"`,
    iCalUId: `uid-${id}`,
    subject: 'Quarterly review',
    body: { content: 'Agenda' },
    start: { dateTime: '2026-11-24T14:00:00.0000000', timeZone: 'UTC' },
    end: { dateTime: '2026-11-24T15:00:00.0000000', timeZone: 'UTC' },
    isAllDay: false,
    isOrganizer: true,
    location: { displayName: 'Room 4' },
    attendees: [],
    originalStartTimeZone: 'GMT Standard Time',
    isReminderOn: true,
    reminderMinutesBeforeStart: 10,
    type: 'singleInstance',
    ...extra,
  };
}

function eventOf(changes: Partial<CalendarEvent>): CalendarEvent {
  const id: string = 'event-1';
  if (!isCalendarEventId(id)) {
    throw new Error('Not an id.');
  }
  return {
    id,
    calendarId: calendar.id,
    uid: 'uid-1',
    title: 'Lunch',
    location: 'Cafe',
    notes: '',
    onlineMeetingUrl: '',
    isAllDay: false,
    start: '2026-07-01T11:00:00.000Z',
    end: '2026-07-01T12:00:00.000Z',
    timeZone: 'Europe/London',
    exceptionDates: [],
    isSeriesInstance: false,
    attendees: [],
    myResponse: ResponseStatus.None,
    isInvitation: false,
    isReadOnly: false,
    updatedAt: '2026-06-01T00:00:00.000Z',
    ...changes,
  };
}

describe('GraphCalendarProvider', (): void => {
  it('lists calendars with the token for Calendars.ReadWrite', async (): Promise<void> => {
    const directory: FakeAccountDirectory = new FakeAccountDirectory(testAccounts);
    const http: ScriptedHttpClient = new ScriptedHttpClient((): HttpResponse =>
      json(200, {
        value: [
          { id: 'a', name: 'Calendar', color: 'lightTeal', canEdit: true },
          { id: 'b', name: 'Birthdays', color: 'auto', canEdit: false },
          { name: 'no id' },
        ],
      }),
    );
    const provider: GraphCalendarProvider = new GraphCalendarProvider(http, directory, (): string => 'UTC');
    await expect(provider.listCalendars(account)).resolves.toEqual([
      { remoteId: 'a', name: 'Calendar', color: CalendarColor.Teal, isReadOnly: false },
      { remoteId: 'b', name: 'Birthdays', color: undefined, isReadOnly: true },
    ]);
    expect(directory.tokenRequests).toEqual([['Calendars.ReadWrite']]);
    expect(http.requests[0]?.headers['Authorization']).toBe('Bearer token-for-account-outlook');
  });

  it('reads the calendar view page by page, in UTC, and only follows links to Graph', async (): Promise<void> => {
    const http: ScriptedHttpClient = new ScriptedHttpClient((request: HttpRequest): HttpResponse => {
      if (request.url.includes('page=2')) {
        return json(200, {
          value: [graphEvent('2', { type: 'occurrence', seriesMasterId: 'series-1' })],
          '@odata.nextLink': 'https://evil.example/steal',
        });
      }
      return json(200, {
        value: [
          graphEvent('1', {
            isOrganizer: false,
            responseStatus: { response: 'notResponded' },
            organizer: { emailAddress: { name: 'Alex', address: 'Alex@Contoso.com' } },
            onlineMeeting: { joinUrl: 'https://teams.microsoft.com/l/meetup-join/abc' },
          }),
          graphEvent('cancelled', { isCancelled: true }),
          graphEvent('allday', {
            isAllDay: true,
            start: { dateTime: '2026-12-25T00:00:00.0000000', timeZone: 'UTC' },
            end: { dateTime: '2026-12-26T00:00:00.0000000', timeZone: 'UTC' },
          }),
        ],
        '@odata.nextLink': 'https://graph.microsoft.com/v1.0/me/calendarView?page=2',
      });
    });
    const provider: GraphCalendarProvider = new GraphCalendarProvider(
      http,
      new FakeAccountDirectory(testAccounts),
      (): string => 'UTC',
    );
    const result: RemoteFetchResult = await provider.fetchRange(account, calendar, {
      start: Date.parse('2026-11-01T00:00:00Z'),
      end: Date.parse('2027-01-01T00:00:00Z'),
    });
    expect(http.requests).toHaveLength(2);
    expect(http.requests[0]?.url).toContain(
      '/me/calendars/AAMkCal%3D/calendarView?startDateTime=2026-11-01T00%3A00%3A00.000Z',
    );
    expect(http.requests[0]?.headers['Prefer']).toContain('outlook.timezone="UTC"');
    expect(result.events.map((event: RemoteFetchResult['events'][number]): string => event.remoteId)).toEqual([
      '1',
      'allday',
      '2',
    ]);
    expect(result.events[0]).toMatchObject({
      etag: 'W/"1-1"',
      data: {
        uid: 'uid-1',
        start: '2026-11-24T14:00:00.000Z',
        timeZone: 'Europe/London',
        isInvitation: true,
        myResponse: ResponseStatus.NeedsAction,
        organizer: { email: 'alex@contoso.com', name: 'Alex' },
        onlineMeetingUrl: 'https://teams.microsoft.com/l/meetup-join/abc',
        reminderMinutes: 10,
      },
    });
    expect(result.events[1]?.data).toMatchObject({ isAllDay: true, start: '2026-12-25', end: '2026-12-26' });
    expect(result.events[2]).toMatchObject({ isSeriesInstance: true, seriesRemoteId: 'series-1' });
  });

  it('creates an event on its own wall clock with a repeat rule', async (): Promise<void> => {
    const http: ScriptedHttpClient = new ScriptedHttpClient((): HttpResponse => json(201, graphEvent('new')));
    const provider: GraphCalendarProvider = new GraphCalendarProvider(
      http,
      new FakeAccountDirectory(testAccounts),
      (): string => 'UTC',
    );
    const result: RemoteWriteResult = await provider.save(account, calendar, {
      event: eventOf({
        attendees: [{ email: 'sam@contoso.com', name: 'Sam', isOptional: true, response: ResponseStatus.NeedsAction }],
        recurrence: {
          frequency: RecurrenceFrequency.Weekly,
          interval: 2,
          count: 6,
          byDay: [{ weekday: Weekday.Wednesday }],
          byMonthDay: [],
          byMonth: [],
          bySetPosition: [],
          weekStart: Weekday.Monday,
        },
        reminderMinutes: 5,
      }),
      series: [],
      scope: EditScope.Series,
    });
    expect(result).toEqual({ remoteId: 'new', etag: 'W/"new-1"' });
    const request: HttpRequest | undefined = http.requests[0];
    expect(request?.method).toBe('POST');
    expect(request?.url).toBe('https://graph.microsoft.com/v1.0/me/calendars/AAMkCal%3D/events');
    expect(JSON.parse(request?.body ?? '{}')).toMatchObject({
      subject: 'Lunch',
      start: { dateTime: '2026-07-01T12:00:00', timeZone: 'GMT Standard Time' },
      end: { dateTime: '2026-07-01T13:00:00', timeZone: 'GMT Standard Time' },
      attendees: [{ emailAddress: { address: 'sam@contoso.com', name: 'Sam' }, type: 'optional' }],
      isReminderOn: true,
      reminderMinutesBeforeStart: 5,
      recurrence: {
        pattern: { type: 'weekly', interval: 2, daysOfWeek: ['wednesday'], firstDayOfWeek: 'monday' },
        range: {
          type: 'numbered',
          numberOfOccurrences: 6,
          startDate: '2026-07-01',
          recurrenceTimeZone: 'GMT Standard Time',
        },
      },
    });
  });

  it('sends its ETag with a change, and reports a conflict', async (): Promise<void> => {
    const http: ScriptedHttpClient = new ScriptedHttpClient((): HttpResponse => json(412, { error: {} }));
    const provider: GraphCalendarProvider = new GraphCalendarProvider(
      http,
      new FakeAccountDirectory(testAccounts),
      (): string => 'UTC',
    );
    await expect(
      provider.save(account, calendar, {
        event: eventOf({}),
        series: [],
        remoteId: 'AAMk-1',
        etag: 'W/"1"',
        scope: EditScope.Series,
      }),
    ).rejects.toBeInstanceOf(CalendarConflictError);
    expect(http.requests[0]).toMatchObject({ method: 'PATCH', headers: { 'If-Match': 'W/"1"' } });
  });

  it("changes only the user's reminder on an invitation", async (): Promise<void> => {
    const http: ScriptedHttpClient = new ScriptedHttpClient((): HttpResponse => json(200, graphEvent('AAMk-3')));
    const provider: GraphCalendarProvider = new GraphCalendarProvider(
      http,
      new FakeAccountDirectory(testAccounts),
      (): string => 'UTC',
    );
    await provider.save(account, calendar, {
      event: eventOf({ isInvitation: true, reminderMinutes: 30 }),
      series: [],
      remoteId: 'AAMk-3',
      etag: 'W/"3"',
      scope: EditScope.Occurrence,
    });
    expect(JSON.parse(http.requests[0]?.body ?? '{}')).toEqual({ isReminderOn: true, reminderMinutesBeforeStart: 30 });
  });

  it('answers an invitation and tells the organiser', async (): Promise<void> => {
    const http: ScriptedHttpClient = new ScriptedHttpClient((): HttpResponse => ({
      status: 202,
      headers: {},
      body: '',
    }));
    const provider: GraphCalendarProvider = new GraphCalendarProvider(
      http,
      new FakeAccountDirectory(testAccounts),
      (): string => 'UTC',
    );
    await provider.respond(account, calendar, {
      record: { event: eventOf({ isInvitation: true }), remoteId: 'AAMk-2', syncState: SyncState.Pending },
      series: [],
      response: InvitationResponse.Tentative,
      ownEmails: [],
    });
    expect(http.requests[0]?.url).toBe('https://graph.microsoft.com/v1.0/me/events/AAMk-2/tentativelyAccept');
    expect(JSON.parse(http.requests[0]?.body ?? '{}')).toEqual({ comment: '', sendResponse: true });
  });

  it('asks Outlook for a Teams call, and shows the link it made', async (): Promise<void> => {
    const joinUrl: string = 'https://teams.microsoft.com/l/meetup-join/19%3ameeting_1';
    const http: ScriptedHttpClient = new ScriptedHttpClient((): HttpResponse =>
      json(201, graphEvent('new', { isOnlineMeeting: true, onlineMeeting: { joinUrl } })),
    );
    const provider: GraphCalendarProvider = new GraphCalendarProvider(
      http,
      new FakeAccountDirectory(testAccounts),
      (): string => 'UTC',
    );

    const result: RemoteWriteResult = await provider.save(account, calendar, {
      event: eventOf({}),
      series: [],
      scope: EditScope.Series,
      addVideoCall: true,
    });

    expect(JSON.parse(http.requests[0]?.body ?? '{}')).toMatchObject({
      isOnlineMeeting: true,
      onlineMeetingProvider: 'teamsForBusiness',
    });
    expect(result.onlineMeetingUrl).toBe(joinUrl);
  });

  it('asks for no call unless the user switched it on', async (): Promise<void> => {
    const http: ScriptedHttpClient = new ScriptedHttpClient((): HttpResponse => json(200, graphEvent('AAMk-4')));
    const provider: GraphCalendarProvider = new GraphCalendarProvider(
      http,
      new FakeAccountDirectory(testAccounts),
      (): string => 'UTC',
    );

    await provider.save(account, calendar, {
      event: eventOf({}),
      series: [],
      remoteId: 'AAMk-4',
      scope: EditScope.Series,
    });

    expect(JSON.parse(http.requests[0]?.body ?? '{}')).not.toHaveProperty('isOnlineMeeting');
  });

  it('proposes a new time with a tentative answer and a note', async (): Promise<void> => {
    const http: ScriptedHttpClient = new ScriptedHttpClient((): HttpResponse => ({
      status: 202,
      headers: {},
      body: '',
    }));
    const provider: GraphCalendarProvider = new GraphCalendarProvider(
      http,
      new FakeAccountDirectory(testAccounts),
      (): string => 'UTC',
    );

    await provider.respond(account, calendar, {
      record: { event: eventOf({ isInvitation: true }), remoteId: 'AAMk-2', syncState: SyncState.Pending },
      series: [],
      response: InvitationResponse.Tentative,
      comment: 'Could we meet an hour later?',
      proposedStart: '2026-07-01T12:00:00.000Z',
      proposedEnd: '2026-07-01T13:00:00.000Z',
      ownEmails: [],
    });

    expect(JSON.parse(http.requests[0]?.body ?? '{}')).toEqual({
      comment: 'Could we meet an hour later?',
      sendResponse: true,
      proposedNewTime: {
        start: { dateTime: '2026-07-01T12:00:00.000', timeZone: 'UTC' },
        end: { dateTime: '2026-07-01T13:00:00.000', timeZone: 'UTC' },
      },
    });
  });

  it('sends no proposed time with an acceptance, which Outlook refuses', async (): Promise<void> => {
    const http: ScriptedHttpClient = new ScriptedHttpClient((): HttpResponse => ({
      status: 202,
      headers: {},
      body: '',
    }));
    const provider: GraphCalendarProvider = new GraphCalendarProvider(
      http,
      new FakeAccountDirectory(testAccounts),
      (): string => 'UTC',
    );

    await provider.respond(account, calendar, {
      record: { event: eventOf({ isInvitation: true }), remoteId: 'AAMk-2', syncState: SyncState.Pending },
      series: [],
      response: InvitationResponse.Accept,
      proposedStart: '2026-07-01T12:00:00.000Z',
      proposedEnd: '2026-07-01T13:00:00.000Z',
      ownEmails: [],
    });

    expect(JSON.parse(http.requests[0]?.body ?? '{}')).toEqual({ comment: '', sendResponse: true });
  });

  it('asks for only what changed since its delta link, and never keeps a link to anywhere else', async (): Promise<void> => {
    const link: string = 'https://graph.microsoft.com/v1.0/me/calendars/AAMkCal%3D/calendarView/delta?$deltatoken=7';
    const http: ScriptedHttpClient = new ScriptedHttpClient((request: HttpRequest): HttpResponse => {
      if (request.url === link) {
        return json(200, {
          value: [graphEvent('changed', { subject: 'Moved' }), { id: 'gone', '@removed': { reason: 'deleted' } }],
          '@odata.deltaLink': 'https://evil.example/delta?$deltatoken=8',
        });
      }
      return json(200, { value: [graphEvent('first')], '@odata.deltaLink': link });
    });
    const now: number = Date.parse('2026-11-20T09:00:00Z');
    const provider: GraphCalendarProvider = new GraphCalendarProvider(
      http,
      new FakeAccountDirectory(testAccounts),
      (): string => 'UTC',
      (): number => now,
    );
    const window: { start: number; end: number } = { start: now - 86_400_000, end: now + 86_400_000 };

    const full: RemoteFetchResult = await provider.fetchEvents(account, calendar, window);
    expect(http.requests[0]?.url).toContain('/me/calendars/AAMkCal%3D/calendarView/delta?startDateTime=');
    expect(full).toMatchObject({ isUnchanged: false, syncToken: `gd1:${String(now)}:${link}` });

    const changes: RemoteFetchResult = await provider.fetchEvents(
      account,
      { ...calendar, syncToken: full.syncToken, lastSyncedAt: '2026-11-20T09:00:00.000Z' },
      window,
    );
    expect(http.requests[1]?.url).toBe(link);
    expect(changes).toMatchObject({ isIncremental: true, removedRemoteIds: ['gone'] });
    expect(changes.events.map((event: RemoteFetchResult['events'][number]): string => event.remoteId)).toEqual([
      'changed',
    ]);
    // The answer's link pointed away from Graph, so the old one is kept.
    expect(changes.syncToken).toBe(`gd1:${String(now)}:${link}`);
  });

  it('starts over with the whole window when Graph no longer honours the delta link', async (): Promise<void> => {
    const link: string = 'https://graph.microsoft.com/v1.0/me/calendars/AAMkCal%3D/calendarView/delta?$deltatoken=old';
    const http: ScriptedHttpClient = new ScriptedHttpClient((request: HttpRequest): HttpResponse =>
      request.url === link
        ? json(410, { error: { code: 'SyncStateNotFound' } })
        : json(200, { value: [graphEvent('a')] }),
    );
    const now: number = Date.parse('2026-11-20T09:00:00Z');
    const provider: GraphCalendarProvider = new GraphCalendarProvider(
      http,
      new FakeAccountDirectory(testAccounts),
      (): string => 'UTC',
      (): number => now,
    );
    const result: RemoteFetchResult = await provider.fetchEvents(
      account,
      { ...calendar, syncToken: `gd1:${String(now)}:${link}`, lastSyncedAt: '2026-11-20T08:00:00.000Z' },
      { start: now, end: now + 86_400_000 },
    );
    expect(result.isIncremental).toBeUndefined();
    expect(result.events).toHaveLength(1);
  });
});
