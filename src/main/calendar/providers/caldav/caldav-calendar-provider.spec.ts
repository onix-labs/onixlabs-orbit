import type { Account } from '@shared/accounts/account';
import type { AccountId } from '@shared/accounts/account-id';
import { CalendarColor } from '@shared/calendar/models/calendar-color';
import { CalendarSourceKind } from '@shared/calendar/models/calendar-source-kind';
import { EditScope } from '@shared/calendar/models/edit-scope';
import { InvitationResponse } from '@shared/calendar/models/invitation-response';
import { ResponseStatus } from '@shared/calendar/models/response-status';
import { describe, expect, it } from 'vitest';

import { CalendarAuthError } from '../../http/calendar-auth-error';
import { CalendarHttpError } from '../../http/calendar-http-error';
import type { HttpRequest } from '../../http/http-request';
import type { HttpResponse } from '../../http/http-response';
import { toEventRecord } from '../../mapping/to-event-record';
import type { CalendarRecord } from '../../storage/calendar-record';
import type { EventRecord } from '../../storage/event-record';
import { IdSource } from '../../support/id-source';
import { FakeAccountDirectory } from '../../testing/fake-account-directory';
import { ScriptedHttpClient } from '../../testing/scripted-http-client';
import { testAccounts } from '../../testing/test-accounts';
import type { RemoteCalendar } from '../remote-calendar';
import type { RemoteFetchResult } from '../remote-fetch-result';
import { CalDavCalendarProvider } from './caldav-calendar-provider';
import type { CalDavServer } from './caldav-server';
import { calDavServerOf } from './caldav-server-of';

const account: Account | undefined = testAccounts[1];
const ids: IdSource = new IdSource();

function multistatus(responses: string): string {
  return `<?xml version="1.0"?><multistatus xmlns="DAV:" xmlns:C="urn:ietf:params:xml:ns:caldav" xmlns:CS="http://calendarserver.org/ns/" xmlns:A="http://apple.com/ns/ical/">${responses}</multistatus>`;
}

function ok(body: string, headers: Record<string, string> = {}): HttpResponse {
  return { status: 207, headers, body };
}

const object: string = [
  'BEGIN:VCALENDAR',
  'VERSION:2.0',
  'BEGIN:VEVENT',
  'UID:dinner@icloud.com',
  'SUMMARY:Dinner',
  'DTSTART;TZID=Europe/London:20261127T190000',
  'DTEND;TZID=Europe/London:20261127T210000',
  'SEQUENCE:2',
  'ORGANIZER:mailto:sam@icloud.com',
  'ATTENDEE;PARTSTAT=NEEDS-ACTION:mailto:matthew@icloud.com',
  'X-APPLE-TRAVEL-ADVISORY-BEHAVIOR:AUTOMATIC',
  'END:VEVENT',
  'END:VCALENDAR',
].join('\r\n');

function server(request: HttpRequest): HttpResponse {
  const url: URL = new URL(request.url);
  if (url.host === 'caldav.icloud.com') {
    return { status: 301, headers: { location: 'https://p52-caldav.icloud.com/' }, body: '' };
  }
  if (request.method === 'PROPFIND' && url.pathname === '/') {
    return ok(
      multistatus(
        '<response><href>/</href><propstat><prop><current-user-principal><href>/1234/principal/</href></current-user-principal></prop><status>HTTP/1.1 200 OK</status></propstat></response>',
      ),
    );
  }
  if (request.method === 'PROPFIND' && url.pathname === '/1234/principal/') {
    return ok(
      multistatus(
        '<response><href>/1234/principal/</href><propstat><prop><C:calendar-home-set><href>https://p52-caldav.icloud.com/1234/calendars/</href></C:calendar-home-set></prop><status>HTTP/1.1 200 OK</status></propstat></response>',
      ),
    );
  }
  if (request.method === 'PROPFIND' && url.pathname === '/1234/calendars/') {
    return ok(
      multistatus(
        '<response><href>/1234/calendars/</href><propstat><prop><resourcetype><collection/></resourcetype></prop><status>HTTP/1.1 200 OK</status></propstat></response>' +
          '<response><href>/1234/calendars/home/</href><propstat><prop><resourcetype><collection/><C:calendar/></resourcetype><displayname>Home</displayname><CS:getctag>ctag-1</CS:getctag><A:calendar-color>#34AADCFF</A:calendar-color><C:supported-calendar-component-set><C:comp name="VEVENT"/></C:supported-calendar-component-set><current-user-privilege-set><privilege><write/></privilege></current-user-privilege-set></prop><status>HTTP/1.1 200 OK</status></propstat></response>' +
          '<response><href>/1234/calendars/reminders/</href><propstat><prop><resourcetype><collection/><C:calendar/></resourcetype><displayname>Reminders</displayname><C:supported-calendar-component-set><C:comp name="VTODO"/></C:supported-calendar-component-set></prop><status>HTTP/1.1 200 OK</status></propstat></response>',
      ),
    );
  }
  if (request.method === 'PROPFIND') {
    return ok(
      multistatus(
        '<response><href>/1234/calendars/home/</href><propstat><prop><CS:getctag>ctag-2</CS:getctag></prop><status>HTTP/1.1 200 OK</status></propstat></response>',
      ),
    );
  }
  if (request.method === 'REPORT') {
    return ok(
      multistatus(
        `<response><href>/1234/calendars/home/dinner.ics</href><propstat><prop><getetag>"e1"</getetag><C:calendar-data><![CDATA[${object}]]></C:calendar-data></prop><status>HTTP/1.1 200 OK</status></propstat></response>`,
      ),
    );
  }
  return { status: 204, headers: { etag: '"e2"' }, body: '' };
}

function setUp(passwords: ReadonlyMap<AccountId, string>): {
  readonly http: ScriptedHttpClient;
  readonly provider: CalDavCalendarProvider;
} {
  const http: ScriptedHttpClient = new ScriptedHttpClient(server);
  return {
    http,
    provider: new CalDavCalendarProvider(
      http,
      new FakeAccountDirectory(testAccounts, passwords),
      ids,
      (): string => 'Europe/London',
    ),
  };
}

describe('CalDavCalendarProvider', (): void => {
  if (account === undefined) {
    throw new Error('No iCloud account.');
  }
  const passwords: ReadonlyMap<AccountId, string> = new Map<AccountId, string>([[account.id, 'abcd-efgh-ijkl-mnop']]);
  const calendar: CalendarRecord = {
    id: ids.calendarId(),
    source: CalendarSourceKind.ICloud,
    accountId: account.id,
    remoteId: 'https://p52-caldav.icloud.com/1234/calendars/home/',
    name: 'Home',
    color: CalendarColor.Cyan,
    isVisible: true,
    isReadOnly: false,
    syncToken: 'ctag-1',
    lastSyncedAt: '2026-11-19T00:00:00.000Z',
    sortOrder: 0,
  };

  it('discovers calendars through the principal and calendar home, following iCloud to its host', async (): Promise<void> => {
    const { http, provider } = setUp(passwords);
    const calendars: ReadonlyArray<RemoteCalendar> = await provider.listCalendars(account);
    expect(calendars).toEqual([
      {
        remoteId: 'https://p52-caldav.icloud.com/1234/calendars/home/',
        name: 'Home',
        color: CalendarColor.Cyan,
        isReadOnly: false,
        syncToken: 'ctag-1',
      },
    ]);
    const expected: string = `Basic ${Buffer.from('matthew@icloud.com:abcd-efgh-ijkl-mnop').toString('base64')}`;
    expect(http.requests.every((request: HttpRequest): boolean => request.headers['Authorization'] === expected)).toBe(
      true,
    );
    expect(http.requests[0]?.headers['Depth']).toBe('0');
  });

  it('asks only for changed calendars, and reads each object with its ETag', async (): Promise<void> => {
    const { http, provider } = setUp(passwords);
    const unchanged: RemoteFetchResult = await provider.fetchEvents(
      account,
      { ...calendar, syncToken: 'ctag-2' },
      { start: 0, end: 1 },
    );
    expect(unchanged.isUnchanged).toBe(true);
    const result: RemoteFetchResult = await provider.fetchEvents(account, calendar, {
      start: Date.parse('2026-11-01T00:00:00Z'),
      end: Date.parse('2027-01-01T00:00:00Z'),
    });
    expect(result).toMatchObject({ isUnchanged: false, syncToken: 'cd1:ctag-2\u0001' });
    expect(result.events[0]).toMatchObject({
      remoteId: 'https://p52-caldav.icloud.com/1234/calendars/home/dinner.ics',
      etag: '"e1"',
      data: {
        title: 'Dinner',
        start: '2026-11-27T19:00:00.000Z',
        isInvitation: true,
        myResponse: ResponseStatus.NeedsAction,
      },
    });
    expect(http.requests.at(-1)?.body).toContain('<c:time-range start="20261101T000000Z" end="20270101T000000Z"/>');
  });

  it('answers an invitation by saving the user as accepted, keeping what Orbit does not model', async (): Promise<void> => {
    const { http, provider } = setUp(passwords);
    const fetched: RemoteFetchResult = await provider.fetchEvents(account, calendar, {
      start: 0,
      end: Date.parse('2027-01-01T00:00:00Z'),
    });
    const remote: RemoteFetchResult['events'][number] | undefined = fetched.events[0];
    if (remote === undefined) {
      throw new Error('Nothing fetched.');
    }
    const record: EventRecord = toEventRecord(remote, calendar, ids.eventId(), 0);
    await provider.respond(account, calendar, {
      record,
      series: [record],
      response: InvitationResponse.Accept,
      ownEmails: ['matthew@icloud.com'],
    });
    const put: HttpRequest | undefined = http.requests.at(-1);
    expect(put).toMatchObject({ method: 'PUT', url: remote.remoteId, headers: { 'If-Match': '"e1"' } });
    const body: string = (put?.body ?? '').replace(/\r\n /g, '');
    expect(body).toContain('PARTSTAT=ACCEPTED');
    expect(body).toContain('SEQUENCE:3');
    expect(body).toContain('X-APPLE-TRAVEL-ADVISORY-BEHAVIOR:AUTOMATIC');
  });

  it('creates new objects only where none exists', async (): Promise<void> => {
    const { http, provider } = setUp(passwords);
    const fetched: RemoteFetchResult = await provider.fetchEvents(account, calendar, {
      start: 0,
      end: Date.parse('2027-01-01T00:00:00Z'),
    });
    const remote: RemoteFetchResult['events'][number] | undefined = fetched.events[0];
    if (remote === undefined) {
      throw new Error('Nothing fetched.');
    }
    const record: EventRecord = toEventRecord(remote, calendar, ids.eventId(), 0);
    const result: Awaited<ReturnType<CalDavCalendarProvider['save']>> = await provider.save(account, calendar, {
      event: { ...record.event, title: 'Dinner at eight' },
      series: [],
      scope: EditScope.Series,
    });
    expect(result.etag).toBe('"e2"');
    expect(result.remoteId).toMatch(/^https:\/\/p52-caldav\.icloud\.com\/1234\/calendars\/home\/[0-9A-F-]+\.ics$/);
    expect(http.requests.at(-1)?.headers['If-None-Match']).toBe('*');
  });

  it('finds the principal through /.well-known/caldav when the root does not say', async (): Promise<void> => {
    const http: ScriptedHttpClient = new ScriptedHttpClient((request: HttpRequest): HttpResponse => {
      const url: URL = new URL(request.url);
      if (url.host === 'caldav.icloud.com' && url.pathname === '/') {
        return ok(
          multistatus(
            '<response><href>/</href><propstat><prop/><status>HTTP/1.1 200 OK</status></propstat></response>',
          ),
        );
      }
      if (url.host === 'caldav.icloud.com' && url.pathname === '/.well-known/caldav') {
        return { status: 301, headers: { location: 'https://p52-caldav.icloud.com/' }, body: '' };
      }
      return server(request);
    });
    const provider: CalDavCalendarProvider = new CalDavCalendarProvider(
      http,
      new FakeAccountDirectory(testAccounts, passwords),
      ids,
      (): string => 'Europe/London',
    );
    const calendars: ReadonlyArray<RemoteCalendar> = await provider.listCalendars(account);
    expect(calendars.map((found: RemoteCalendar): string => found.name)).toEqual(['Home']);
  });

  it('asks for the ETag when the server stored a PUT without sending one', async (): Promise<void> => {
    const http: ScriptedHttpClient = new ScriptedHttpClient((request: HttpRequest): HttpResponse => {
      if (request.method === 'PUT') {
        return { status: 201, headers: {}, body: '' };
      }
      if (request.method === 'PROPFIND') {
        return ok(
          multistatus(
            '<response><href>/1234/calendars/home/x.ics</href><propstat><prop><getetag>"e9"</getetag></prop><status>HTTP/1.1 200 OK</status></propstat></response>',
          ),
        );
      }
      return server(request);
    });
    const provider: CalDavCalendarProvider = new CalDavCalendarProvider(
      http,
      new FakeAccountDirectory(testAccounts, passwords),
      ids,
      (): string => 'Europe/London',
    );
    const record: EventRecord | undefined = (
      await setUp(passwords).provider.fetchEvents(account, calendar, {
        start: 0,
        end: Date.parse('2027-01-01T00:00:00Z'),
      })
    ).events.map((remote: RemoteFetchResult['events'][number]): EventRecord =>
      toEventRecord(remote, calendar, ids.eventId(), 0),
    )[0];
    if (record === undefined) {
      throw new Error('Nothing fetched.');
    }
    const result: Awaited<ReturnType<CalDavCalendarProvider['save']>> = await provider.save(account, calendar, {
      remoteId: 'https://p52-caldav.icloud.com/1234/calendars/home/x.ics',
      etag: undefined,
      event: record.event,
      series: [],
      scope: EditScope.Series,
    });
    expect(result.etag).toBe('"e9"');
    const put: HttpRequest | undefined = http.requests.find(
      (request: HttpRequest): boolean => request.method === 'PUT',
    );
    expect(put?.headers['If-None-Match']).toBeUndefined();
    expect(put?.headers['If-Match']).toBeUndefined();
  });

  it('needs an app-specific password, and never sends it elsewhere', async (): Promise<void> => {
    await expect(setUp(new Map<AccountId, string>()).provider.listCalendars(account)).rejects.toBeInstanceOf(
      CalendarAuthError,
    );
    const { provider } = setUp(passwords);
    await expect(
      provider.delete(account, calendar, { remoteId: 'https://attacker.example/steal.ics', scope: EditScope.Series }),
    ).rejects.toBeInstanceOf(CalendarHttpError);
  });

  it('makes do with a server that names no principal or calendar home', async (): Promise<void> => {
    const calendarHome: string =
      '<response><href>/dav/</href><propstat><prop><resourcetype><collection/></resourcetype></prop><status>HTTP/1.1 200 OK</status></propstat></response>' +
      '<response><href>/dav/work/</href><propstat><prop><resourcetype><collection/><C:calendar/></resourcetype><displayname>Work</displayname></prop><status>HTTP/1.1 200 OK</status></propstat></response>';
    const withoutPrincipal: ScriptedHttpClient = new ScriptedHttpClient((request: HttpRequest): HttpResponse => {
      const url: URL = new URL(request.url);
      if (url.pathname === '/.well-known/caldav') {
        return { status: 404, headers: {}, body: '' };
      }
      return request.headers['Depth'] === '1'
        ? ok(multistatus(calendarHome))
        : ok(
            multistatus(
              '<response><href>/dav/</href><propstat><prop/><status>HTTP/1.1 200 OK</status></propstat></response>',
            ),
          );
    });
    const withoutHome: ScriptedHttpClient = new ScriptedHttpClient((request: HttpRequest): HttpResponse => {
      const url: URL = new URL(request.url);
      if (url.pathname === '/') {
        return ok(
          multistatus(
            '<response><href>/</href><propstat><prop><current-user-principal><href>/dav/</href></current-user-principal></prop><status>HTTP/1.1 200 OK</status></propstat></response>',
          ),
        );
      }
      return request.headers['Depth'] === '1'
        ? ok(multistatus(calendarHome))
        : ok(
            multistatus(
              '<response><href>/dav/</href><propstat><prop/><status>HTTP/1.1 200 OK</status></propstat></response>',
            ),
          );
    });
    const server: CalDavServer = calDavServerOf({
      url: 'https://dav.example.com/',
      username: 'ada',
      allowsUnencrypted: false,
      trustedOrigins: [],
    });

    for (const http of [withoutPrincipal, withoutHome]) {
      const provider: CalDavCalendarProvider = new CalDavCalendarProvider(
        http,
        new FakeAccountDirectory(testAccounts, passwords),
        ids,
        (): string => 'Europe/London',
      );
      const calendars: ReadonlyArray<RemoteCalendar> = await provider.listCalendarsWith(server, 'ada', 'secret');
      expect(calendars.map((found: RemoteCalendar): string => found.remoteId)).toEqual([
        'https://dav.example.com/dav/work/',
      ]);
    }
  });

  it('stops using a password iCloud refused, until the user enters a new one', async (): Promise<void> => {
    const directory: FakeAccountDirectory = new FakeAccountDirectory(testAccounts, passwords);
    const provider: CalDavCalendarProvider = new CalDavCalendarProvider(
      new ScriptedHttpClient((): HttpResponse => ({ status: 401, headers: {}, body: '' })),
      directory,
      ids,
      (): string => 'Europe/London',
    );
    await expect(provider.listCalendars(account)).rejects.toBeInstanceOf(CalendarAuthError);
    expect(directory.refused).toEqual([account.id]);
  });
});
