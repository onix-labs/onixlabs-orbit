import type { Account } from '@shared/accounts/account';
import { AccountCapability } from '@shared/accounts/account-capability';
import type { AccountId } from '@shared/accounts/account-id';
import { AccountProvider } from '@shared/accounts/account-provider';
import { isAccountId } from '@shared/accounts/is-account-id';
import type { CalendarAttendee } from '@shared/calendar/models/calendar-attendee';
import { CalendarColor } from '@shared/calendar/models/calendar-color';
import { CalendarSourceKind } from '@shared/calendar/models/calendar-source-kind';
import { EditScope } from '@shared/calendar/models/edit-scope';
import { InvitationResponse } from '@shared/calendar/models/invitation-response';
import { ResponseStatus } from '@shared/calendar/models/response-status';
import type { PersonSchedule } from '@shared/calendar/models/person-schedule';
import { ScheduleStatus } from '@shared/calendar/models/schedule-status';
import { beforeEach, describe, expect, it } from 'vitest';

import { CalendarAuthError } from '../../http/calendar-auth-error';
import { CalendarConflictError } from '../../http/calendar-conflict-error';
import type { HttpRequest } from '../../http/http-request';
import type { HttpResponse } from '../../http/http-response';
import { toEventRecord } from '../../mapping/to-event-record';
import type { CalendarRecord } from '../../storage/calendar-record';
import type { EventRecord } from '../../storage/event-record';
import { IdSource } from '../../support/id-source';
import { FakeAccountDirectory } from '../../testing/fake-account-directory';
import { ScriptedHttpClient } from '../../testing/scripted-http-client';
import type { RemoteCalendar } from '../remote-calendar';
import type { RemoteEvent } from '../remote-event';
import type { RemoteFetchResult } from '../remote-fetch-result';
import type { SyncWindow } from '../sync-window';
import { GoogleCalendarProvider } from './google-calendar-provider';

function accountId(value: string): AccountId {
  if (!isAccountId(value)) {
    throw new Error(value);
  }
  return value;
}

const account: Account = {
  id: accountId('account-gmail'),
  provider: AccountProvider.Google,
  email: 'ada@gmail.example',
  displayName: 'Ada',
  capabilities: [AccountCapability.Mail, AccountCapability.Calendar],
};
const ids: IdSource = new IdSource();
const now: number = Date.parse('2026-11-20T09:00:00Z');
const window: SyncWindow = {
  start: Date.parse('2026-09-21T09:00:00Z'),
  end: Date.parse('2027-11-20T09:00:00Z'),
};
const events: string = 'https://www.googleapis.com/calendar/v3/calendars/ada%40gmail.example/events';

function json(body: unknown, status: number = 200, headers: Record<string, string> = {}): HttpResponse {
  return { status, headers, body: JSON.stringify(body) };
}

const dinner: Record<string, unknown> = {
  id: 'dinner',
  etag: '"1"',
  status: 'confirmed',
  summary: 'Dinner',
  description: 'At Sam’s',
  location: 'London',
  start: { dateTime: '2026-11-27T19:00:00Z', timeZone: 'Europe/London' },
  end: { dateTime: '2026-11-27T21:00:00Z', timeZone: 'Europe/London' },
  iCalUID: 'dinner@google.com',
  organizer: { email: 'ada@gmail.example', self: true },
  reminders: { useDefault: true },
};
const standUp: Record<string, unknown> = {
  id: 'standup_20261123T090000Z',
  etag: '"2"',
  summary: 'Stand-up',
  start: { dateTime: '2026-11-23T10:00:00+01:00', timeZone: 'Europe/Paris' },
  end: { dateTime: '2026-11-23T10:15:00+01:00', timeZone: 'Europe/Paris' },
  recurringEventId: 'standup',
  originalStartTime: { dateTime: '2026-11-23T10:00:00+01:00' },
  iCalUID: 'standup@google.com',
  organizer: { email: 'sam@example.com', displayName: 'Sam' },
  attendees: [
    { email: 'sam@example.com', organizer: true, responseStatus: 'accepted' },
    { email: 'Ada@gmail.example', self: true, responseStatus: 'needsAction', comment: 'Late' },
    { email: 'room-1@resource.calendar.google.com', resource: true, responseStatus: 'accepted' },
  ],
  conferenceData: { entryPoints: [{ entryPointType: 'video', uri: 'https://meet.google.com/abc-defg-hij' }] },
  reminders: {
    useDefault: false,
    overrides: [
      { method: 'popup', minutes: 5 },
      { method: 'popup', minutes: 30 },
    ],
  },
};
const holiday: Record<string, unknown> = {
  id: 'holiday',
  etag: '"3"',
  summary: 'Holiday',
  start: { date: '2026-12-24' },
  end: { date: '2026-12-27' },
};

describe('GoogleCalendarProvider', (): void => {
  let directory: FakeAccountDirectory;
  let answer: (request: HttpRequest) => HttpResponse;
  let http: ScriptedHttpClient;
  let waits: Array<number>;
  let provider: GoogleCalendarProvider;
  let calendar: CalendarRecord;

  beforeEach((): void => {
    directory = new FakeAccountDirectory([account]);
    answer = (request: HttpRequest): HttpResponse => json({ error: { message: request.url } }, 404);
    http = new ScriptedHttpClient((request: HttpRequest): HttpResponse => answer(request));
    waits = [];
    provider = new GoogleCalendarProvider(
      http,
      directory,
      (): string => 'Europe/London',
      async (milliseconds: number): Promise<void> => {
        waits.push(milliseconds);
        await Promise.resolve();
      },
      (): number => now,
    );
    calendar = {
      id: ids.calendarId(),
      source: CalendarSourceKind.Google,
      accountId: account.id,
      remoteId: 'ada@gmail.example',
      name: 'Ada',
      color: CalendarColor.Blue,
      isVisible: true,
      isReadOnly: false,
      sortOrder: 0,
    };
  });

  function query(request: HttpRequest | undefined): URLSearchParams {
    return new URL(request?.url ?? 'https://x.example/').searchParams;
  }

  it('lists the calendars across pages, with the narrow scopes', async (): Promise<void> => {
    answer = (request: HttpRequest): HttpResponse =>
      query(request).get('pageToken') === null
        ? json({
            items: [
              {
                id: 'ada@gmail.example',
                summary: 'Ada',
                backgroundColor: '#9fe1e7',
                accessRole: 'owner',
                primary: true,
              },
              {
                id: 'family',
                summary: 'Family',
                summaryOverride: 'Home',
                backgroundColor: '#f83a22',
                accessRole: 'writer',
              },
              { id: 'busy', summary: 'Busy only', accessRole: 'freeBusyReader' },
            ],
            nextPageToken: 'p2',
          })
        : json({
            items: [
              { id: 'holidays', summary: 'UK holidays', accessRole: 'reader' },
              { id: 'old', deleted: true },
            ],
          });
    const calendars: ReadonlyArray<RemoteCalendar> = await provider.listCalendars(account);
    expect(calendars).toEqual([
      { remoteId: 'ada@gmail.example', name: 'Ada', color: CalendarColor.Cyan, isReadOnly: false },
      { remoteId: 'family', name: 'Home', color: CalendarColor.Coral, isReadOnly: false },
      { remoteId: 'holidays', name: 'UK holidays', color: undefined, isReadOnly: true },
    ]);
    expect(http.requests[0]?.url).toBe('https://www.googleapis.com/calendar/v3/users/me/calendarList?maxResults=250');
    expect(http.requests[0]?.headers['Authorization']).toBe('Bearer token-for-account-gmail');
    expect(directory.tokenRequests[0]).toEqual([
      'https://www.googleapis.com/auth/calendar.calendarlist.readonly',
      'https://www.googleapis.com/auth/calendar.events',
    ]);
  });

  it('fetches the window with occurrences expanded, and keeps the sync token', async (): Promise<void> => {
    answer = (): HttpResponse =>
      json({
        timeZone: 'Europe/London',
        defaultReminders: [{ method: 'popup', minutes: 10 }],
        items: [dinner, standUp, holiday, { id: 'gone', status: 'cancelled' }],
        nextSyncToken: 'sync-1',
      });
    const result: RemoteFetchResult = await provider.fetchEvents(account, calendar, window);
    const sent: URLSearchParams = query(http.requests[0]);
    expect(http.requests[0]?.url.startsWith(`${events}?`)).toBe(true);
    expect(sent.get('singleEvents')).toBe('true');
    expect(sent.get('timeMin')).toBe('2026-09-21T09:00:00.000Z');
    expect(sent.get('timeMax')).toBe('2027-11-20T09:00:00.000Z');
    expect(result.isIncremental).toBeUndefined();
    expect(result.syncToken).toBe(`g1:${String(now)}:sync-1`);
    expect(result.events.map((event: RemoteEvent): string => event.remoteId)).toEqual([
      'dinner',
      'standup_20261123T090000Z',
      'holiday',
    ]);
    const [own, invitation, allDay] = result.events;
    expect(own).toMatchObject({
      etag: '"1"',
      isSeriesInstance: false,
      data: {
        uid: 'dinner@google.com',
        title: 'Dinner',
        notes: 'At Sam’s',
        start: '2026-11-27T19:00:00.000Z',
        timeZone: 'Europe/London',
        reminderMinutes: 10,
        isInvitation: false,
        myResponse: ResponseStatus.None,
      },
    });
    expect(invitation).toMatchObject({
      seriesRemoteId: 'standup',
      isSeriesInstance: true,
      data: {
        start: '2026-11-23T09:00:00.000Z',
        timeZone: 'Europe/Paris',
        onlineMeetingUrl: 'https://meet.google.com/abc-defg-hij',
        isInvitation: true,
        myResponse: ResponseStatus.NeedsAction,
        reminderMinutes: 30,
        moreReminderMinutes: [5],
        organizer: { email: 'sam@example.com', name: 'Sam' },
      },
    });
    expect(invitation?.data.attendees.map((attendee: CalendarAttendee): string => attendee.email)).toEqual([
      'sam@example.com',
      'ada@gmail.example',
    ]);
    expect(allDay?.data).toMatchObject({ isAllDay: true, start: '2026-12-24', end: '2026-12-27' });
  });

  it('then asks only for what changed, and starts over when Google forgets the token', async (): Promise<void> => {
    const synced: CalendarRecord = {
      ...calendar,
      syncToken: `g1:${String(now - 60_000)}:sync-1`,
      lastSyncedAt: new Date(now - 60_000).toISOString(),
    };
    answer = (): HttpResponse =>
      json({
        items: [
          { ...dinner, summary: 'Dinner at eight' },
          { id: 'standup_20261123T090000Z', status: 'cancelled' },
          { ...holiday, id: 'far', start: { date: '2030-01-01' }, end: { date: '2030-01-02' } },
        ],
        nextSyncToken: 'sync-2',
      });
    const changes: RemoteFetchResult = await provider.fetchEvents(account, synced, window);
    expect(query(http.requests[0]).get('syncToken')).toBe('sync-1');
    expect(query(http.requests[0]).get('timeMin')).toBeNull();
    expect(changes).toMatchObject({
      isIncremental: true,
      isUnchanged: false,
      removedRemoteIds: ['standup_20261123T090000Z', 'far'],
      syncToken: `g1:${String(now - 60_000)}:sync-2`,
    });
    expect(changes.events.map((event: RemoteEvent): string => event.data.title)).toEqual(['Dinner at eight']);

    answer = (request: HttpRequest): HttpResponse =>
      query(request).has('syncToken')
        ? json({ error: { errors: [{ reason: 'fullSyncRequired' }] } }, 410)
        : json({ items: [dinner], nextSyncToken: 'sync-3' });
    const whole: RemoteFetchResult = await provider.fetchEvents(account, synced, window);
    expect(whole.isIncremental).toBeUndefined();
    expect(whole.syncToken).toBe(`g1:${String(now)}:sync-3`);
  });

  it('fetches the whole window again once a day', async (): Promise<void> => {
    answer = (): HttpResponse => json({ items: [], nextSyncToken: 'sync-9' });
    await provider.fetchEvents(
      account,
      { ...calendar, syncToken: `g1:${String(now - 25 * 3_600_000)}:sync-1`, lastSyncedAt: '2026-11-19T00:00:00Z' },
      window,
    );
    expect(query(http.requests[0]).has('syncToken')).toBe(false);
    expect(query(http.requests[0]).get('timeMin')).not.toBeNull();
  });

  it('creates events, and changes them only if Google’s copy is the one Orbit saw', async (): Promise<void> => {
    answer = (request: HttpRequest): HttpResponse => {
      if (request.method === 'POST') {
        return json({ ...dinner, id: 'new-1', etag: '"7"' });
      }
      if (request.method === 'GET') {
        return json(standUp);
      }
      return request.headers['If-Match'] === '"1"' ? json({ ...dinner, etag: '"8"' }) : json({}, 412);
    };
    const fetched: EventRecord = toEventRecord(
      {
        remoteId: 'dinner',
        etag: '"1"',
        isSeriesInstance: false,
        data: { ...(await mapped(dinner)).data, attendees: [] },
      },
      calendar,
      ids.eventId(),
      now,
    );
    const created: Awaited<ReturnType<GoogleCalendarProvider['save']>> = await provider.save(account, calendar, {
      event: { ...fetched.event, reminderMinutes: 15 },
      series: [],
      scope: EditScope.Series,
    });
    expect(created).toEqual({ remoteId: 'new-1', etag: '"7"' });
    const post: HttpRequest | undefined = http.requests[0];
    expect(post?.url).toBe(`${events}?sendUpdates=all`);
    expect(JSON.parse(post?.body ?? '{}')).toMatchObject({
      summary: 'Dinner',
      start: { dateTime: '2026-11-27T19:00:00.000Z', timeZone: 'Europe/London' },
      reminders: { useDefault: false, overrides: [{ method: 'popup', minutes: 15 }] },
    });

    await expect(
      provider.save(account, calendar, {
        event: fetched.event,
        series: [],
        remoteId: 'dinner',
        etag: '"1"',
        scope: EditScope.Series,
      }),
    ).resolves.toEqual({ remoteId: 'dinner', etag: '"8"' });
    await expect(
      provider.save(account, calendar, {
        event: fetched.event,
        series: [],
        remoteId: 'dinner',
        etag: '"0"',
        scope: EditScope.Series,
      }),
    ).rejects.toBeInstanceOf(CalendarConflictError);
  });

  it('keeps the guests’ answers and the room when the organiser changes the guests', async (): Promise<void> => {
    answer = (request: HttpRequest): HttpResponse =>
      request.method === 'GET'
        ? json({ ...standUp, organizer: { email: 'ada@gmail.example', self: true } })
        : json(standUp);
    const record: EventRecord = toEventRecord(await mapped(standUp), calendar, ids.eventId(), now);
    await provider.save(account, calendar, {
      event: {
        ...record.event,
        isInvitation: false,
        attendees: [
          { email: 'sam@example.com', name: '', response: ResponseStatus.Accepted, isOptional: true },
          { email: 'kim@example.com', name: 'Kim', response: ResponseStatus.NeedsAction, isOptional: false },
        ],
      },
      series: [],
      remoteId: 'standup_20261123T090000Z',
      etag: '"2"',
      scope: EditScope.Occurrence,
    });
    const patch: HttpRequest | undefined = http.requests.find(
      (request: HttpRequest): boolean => request.method === 'PATCH',
    );
    expect(JSON.parse(patch?.body ?? '{}')).toMatchObject({
      attendees: [
        { email: 'sam@example.com', organizer: true, responseStatus: 'accepted', optional: true },
        { email: 'kim@example.com', displayName: 'Kim', optional: false },
        { email: 'room-1@resource.calendar.google.com', resource: true, responseStatus: 'accepted' },
      ],
    });
    expect(patch?.headers['If-Match']).toBe('"2"');
  });

  it('answers an invitation by changing only the user’s own response, on the series', async (): Promise<void> => {
    answer = (request: HttpRequest): HttpResponse =>
      request.method === 'GET' ? json({ ...standUp, id: 'standup', etag: '"s1"' }) : json(standUp);
    const record: EventRecord = toEventRecord(await mapped(standUp), calendar, ids.eventId(), now);
    await provider.respond(account, calendar, {
      record,
      series: [record],
      response: InvitationResponse.Accept,
      comment: 'See you there',
      ownEmails: ['ada@gmail.example'],
    });
    expect(http.requests.map((request: HttpRequest): string => `${request.method} ${request.url}`)).toEqual([
      `GET ${events}/standup`,
      `PATCH ${events}/standup?sendUpdates=all`,
    ]);
    const patch: HttpRequest | undefined = http.requests[1];
    expect(patch?.headers['If-Match']).toBe('"s1"');
    expect(JSON.parse(patch?.body ?? '{}')).toEqual({
      attendees: [
        { email: 'sam@example.com', organizer: true, responseStatus: 'accepted' },
        { email: 'Ada@gmail.example', self: true, responseStatus: 'accepted', comment: 'See you there' },
        { email: 'room-1@resource.calendar.google.com', resource: true, responseStatus: 'accepted' },
      ],
    });
  });

  it('deletes one occurrence or the whole series, and an event already gone is fine', async (): Promise<void> => {
    answer = (): HttpResponse => ({ status: 410, headers: {}, body: '' });
    await provider.delete(account, calendar, {
      remoteId: 'standup_20261123T090000Z',
      etag: '"2"',
      seriesRemoteId: 'standup',
      scope: EditScope.Occurrence,
    });
    await provider.delete(account, calendar, {
      remoteId: 'standup_20261123T090000Z',
      seriesRemoteId: 'standup',
      scope: EditScope.Series,
    });
    expect(http.requests.map((request: HttpRequest): string => request.url)).toEqual([
      `${events}/standup_20261123T090000Z?sendUpdates=all`,
      `${events}/standup?sendUpdates=all`,
    ]);
    expect(http.requests[0]?.headers['If-Match']).toBe('"2"');
    expect(http.requests[1]?.headers['If-Match']).toBeUndefined();
  });

  it('asks Google for a Meet call, and shows the link it made', async (): Promise<void> => {
    answer = (): HttpResponse =>
      json({ ...dinner, id: 'new-2', etag: '"9"', hangoutLink: 'https://meet.google.com/abc-defg-hij' });
    const fetched: EventRecord = toEventRecord(
      {
        remoteId: 'dinner',
        etag: '"1"',
        isSeriesInstance: false,
        data: { ...(await mapped(dinner)).data, attendees: [] },
      },
      calendar,
      ids.eventId(),
      now,
    );

    const created: Awaited<ReturnType<GoogleCalendarProvider['save']>> = await provider.save(account, calendar, {
      event: fetched.event,
      series: [],
      scope: EditScope.Series,
      addVideoCall: true,
    });

    expect(query(http.requests[0]).get('conferenceDataVersion')).toBe('1');
    expect(JSON.parse(http.requests[0]?.body ?? '{}')).toMatchObject({
      conferenceData: { createRequest: { conferenceSolutionKey: { type: 'hangoutsMeet' } } },
    });
    expect(created.onlineMeetingUrl).toBe('https://meet.google.com/abc-defg-hij');
  });

  it('changes and deletes a meeting without telling the guests when the user says not to', async (): Promise<void> => {
    answer = (request: HttpRequest): HttpResponse =>
      request.method === 'DELETE' ? { status: 204, headers: {}, body: '' } : json({ ...dinner, etag: '"8"' });
    const fetched: EventRecord = toEventRecord(
      { remoteId: 'dinner', etag: '"1"', isSeriesInstance: false, data: (await mapped(dinner)).data },
      calendar,
      ids.eventId(),
      now,
    );

    await provider.save(account, calendar, {
      event: fetched.event,
      series: [],
      remoteId: 'dinner',
      etag: '"1"',
      scope: EditScope.Series,
      notifyAttendees: false,
    });
    await provider.delete(account, calendar, { remoteId: 'dinner', scope: EditScope.Series, notifyAttendees: false });

    const writes: ReadonlyArray<HttpRequest> = http.requests.filter(
      (request: HttpRequest): boolean => request.method !== 'GET',
    );
    expect(writes.map((request: HttpRequest): string | null => query(request).get('sendUpdates'))).toEqual([
      'none',
      'none',
    ]);
    expect(query(writes[0]).get('conferenceDataVersion')).toBeNull();
  });

  it('asks Google when people are busy, and keeps those it can’t show unknown', async (): Promise<void> => {
    answer = (): HttpResponse =>
      json({
        calendars: {
          'grace@workspace.example': { busy: [{ start: '2026-11-24T10:00:00Z', end: '2026-11-24T11:00:00Z' }] },
          'eve@elsewhere.example': { errors: [{ domain: 'global', reason: 'notFound' }] },
        },
      });

    const people: ReadonlyArray<PersonSchedule> = await provider.fetchSchedules(
      account,
      ['Grace@Workspace.example', 'eve@elsewhere.example', 'nobody@example.com'],
      { start: Date.parse('2026-11-24T00:00:00Z'), end: Date.parse('2026-11-25T00:00:00Z') },
    );

    expect(http.requests[0]?.url).toBe('https://www.googleapis.com/calendar/v3/freeBusy');
    expect(JSON.parse(http.requests[0]?.body ?? '{}')).toEqual({
      timeMin: '2026-11-24T00:00:00.000Z',
      timeMax: '2026-11-25T00:00:00.000Z',
      items: [{ id: 'Grace@Workspace.example' }, { id: 'eve@elsewhere.example' }, { id: 'nobody@example.com' }],
    });
    expect(people.map((person: PersonSchedule): string => person.status)).toEqual([
      ScheduleStatus.Known,
      ScheduleStatus.Unknown,
      ScheduleStatus.Unknown,
    ]);
    expect(people[0]?.busy).toHaveLength(1);
  });

  it('waits out Google’s rate limit, and explains a Calendar API that is switched off', async (): Promise<void> => {
    let calls: number = 0;
    answer = (): HttpResponse => {
      calls++;
      return calls === 1 ? json({ error: { errors: [{ reason: 'rateLimitExceeded' }] } }, 403) : json({ items: [] });
    };
    await expect(provider.listCalendars(account)).resolves.toEqual([]);
    expect(waits).toEqual([1000]);

    answer = (): HttpResponse => json({ error: { errors: [{ reason: 'accessNotConfigured' }] } }, 403);
    await expect(provider.listCalendars(account)).rejects.toThrow(CalendarAuthError);
    await expect(provider.listCalendars(account)).rejects.toThrow(/Google Calendar API/);
  });

  async function mapped(dto: Record<string, unknown>): Promise<RemoteEvent> {
    const saved: (request: HttpRequest) => HttpResponse = answer;
    answer = (): HttpResponse => json({ timeZone: 'Europe/London', items: [dto] });
    const result: RemoteFetchResult = await provider.fetchEvents(account, calendar, window);
    answer = saved;
    http.requests.length = 0;
    const event: RemoteEvent | undefined = result.events[0];
    if (event === undefined) {
      throw new Error('Nothing mapped.');
    }
    return event;
  }
});
