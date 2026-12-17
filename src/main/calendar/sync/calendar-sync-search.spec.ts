import type { Account } from '@shared/accounts/account';
import { AccountCapability } from '@shared/accounts/account-capability';
import type { AccountId } from '@shared/accounts/account-id';
import { AccountProvider } from '@shared/accounts/account-provider';
import { isAccountId } from '@shared/accounts/is-account-id';
import type { CalDavServerSettings } from '@shared/calendar/caldav/caldav-server-settings';
import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';
import { CalendarSourceKind } from '@shared/calendar/models/calendar-source-kind';
import type { SearchEventsResult } from '@shared/calendar/requests/search-events-result';
import { beforeEach, describe, expect, it } from 'vitest';

import type { HttpRequest } from '../http/http-request';
import type { HttpResponse } from '../http/http-response';
import { CalDavCalendarProvider } from '../providers/caldav/caldav-calendar-provider';
import type { CalDavServer } from '../providers/caldav/caldav-server';
import { calDavServerOf } from '../providers/caldav/caldav-server-of';
import { CalDavServerSource } from '../providers/caldav/caldav-server-source';
import type { CalendarProvider } from '../providers/calendar-provider';
import { GoogleCalendarProvider } from '../providers/google/google-calendar-provider';
import { GraphCalendarProvider } from '../providers/graph/graph-calendar-provider';
import type { CalendarRecord } from '../storage/calendar-record';
import type { EventRecord } from '../storage/event-record';
import { CalendarTestBed } from '../testing/calendar-test-bed';
import { createTestSync } from '../testing/create-test-sync';
import { FakeAccountDirectory } from '../testing/fake-account-directory';
import { FakeCalDavServer } from '../testing/fake-caldav-server';
import { FakeGoogleServer } from '../testing/fake-google-server';
import { FakeGraphServer } from '../testing/fake-graph-server';
import { ManualScheduler } from '../testing/manual-scheduler';
import { testAccounts } from '../testing/test-accounts';
import type { CalendarSync } from './calendar-sync';

function accountId(value: string): AccountId {
  if (!isAccountId(value)) {
    throw new Error(value);
  }
  return value;
}

const outlook: ReadonlyArray<Account> = testAccounts.slice(0, 1);
const google: Account = {
  id: accountId('account-gmail'),
  provider: AccountProvider.Google,
  email: 'ada@gmail.example',
  displayName: 'Ada',
  capabilities: [AccountCapability.Mail, AccountCapability.Calendar],
};
const fastmail: Account = {
  id: accountId('account-fastmail'),
  provider: AccountProvider.CalDav,
  email: 'ada@fastmail.example',
  displayName: 'ada@fastmail.example',
  capabilities: [AccountCapability.Calendar],
};
const settings: CalDavServerSettings = {
  url: FakeCalDavServer.url,
  username: 'ada',
  allowsUnencrypted: false,
  trustedOrigins: [],
};

/** The server the account was connected with, as the settings store would give it. */
class FixedServerSource extends CalDavServerSource {
  public async serverFor(): Promise<CalDavServer> {
    return Promise.resolve(calDavServerOf(settings));
  }
}

/** A Graph that answers the sync but never a search, as a server that hangs. */
class HangingSearchServer extends FakeGraphServer {
  public override async send(request: HttpRequest): Promise<HttpResponse> {
    if (request.method === 'GET' && new URL(request.url).pathname.endsWith('/events')) {
      return new Promise<HttpResponse>((): void => undefined);
    }
    return super.send(request);
  }
}

function graphTime(text: string): Record<string, string> {
  return { dateTime: `${text}.0000000`, timeZone: 'UTC' };
}

function titles(list: ReadonlyArray<CalendarOccurrence>): ReadonlyArray<string> {
  return list.map((occurrence: CalendarOccurrence): string => `${occurrence.start.slice(0, 10)} ${occurrence.title}`);
}

function icsObject(uid: string, title: string, day: string): string {
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `SUMMARY:${title}`,
    `DTSTART;TZID=Europe/London:${day}T190000`,
    `DTEND;TZID=Europe/London:${day}T200000`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

describe('CalendarSync.searchAccounts with Outlook', (): void => {
  let bed: CalendarTestBed;
  let server: FakeGraphServer;
  let scheduler: ManualScheduler;
  let sync: CalendarSync;

  function start(fake: FakeGraphServer): void {
    server = fake;
    scheduler = new ManualScheduler();
    const provider: GraphCalendarProvider = new GraphCalendarProvider(server, bed.directory, (): string => 'UTC');
    sync = createTestSync(
      bed,
      new Map<AccountProvider, CalendarProvider>([[AccountProvider.Microsoft, provider]]),
      scheduler,
    );
  }

  async function search(text: string): Promise<SearchEventsResult> {
    return bed.service.placeFound(await sync.searchAccounts(text), bed.clock.now());
  }

  beforeEach(async (): Promise<void> => {
    bed = await new CalendarTestBed(outlook).start();
    start(new FakeGraphServer());
  });

  it('finds an event from before the kept window by its title, and keeps nothing', async (): Promise<void> => {
    server.add({
      subject: 'Dentist check-up',
      start: graphTime('2025-03-10T09:00:00'),
      end: graphTime('2025-03-10T09:30:00'),
    });
    server.add({
      subject: 'Dentist again',
      start: graphTime('2028-06-01T09:00:00'),
      end: graphTime('2028-06-01T09:30:00'),
    });
    await sync.syncNow();

    const found: SearchEventsResult = await search('dent');

    expect(titles(found.past)).toEqual(['2025-03-10 Dentist check-up']);
    expect(titles(found.upcoming)).toEqual(['2028-06-01 Dentist again']);
    const calendar: CalendarRecord | undefined = (await bed.calendars.list()).find(
      (item: CalendarRecord): boolean => item.accountId !== undefined,
    );
    expect(await bed.events.inCalendar(calendar?.id ?? bed.ids.calendarId())).toEqual([]);
    const filter: string = new URL(server.sent('GET').at(-1)?.url ?? 'https://x').searchParams.get('$filter') ?? '';
    expect(filter).toContain("contains(subject,'dent')");
    expect(filter).toContain("start/dateTime lt '2026-09-21T09:00:00'");
    expect(filter).toContain("start/dateTime ge '2027-11-20T09:00:00'");
  });

  it('leaves out what this computer keeps, and what the server matched but the words don’t', async (): Promise<void> => {
    server.add({ subject: 'Dentist', start: graphTime('2025-03-10T09:00:00'), end: graphTime('2025-03-10T09:30:00') });
    // Graph matches anywhere in the title; Orbit matches the start of a word, as it does here.
    server.add({
      subject: 'Accident report',
      start: graphTime('2025-01-10T09:00:00'),
      end: graphTime('2025-01-10T10:00:00'),
    });
    await sync.syncNow();
    // The user went to last March, so its events are kept, and this computer's search finds them.
    await sync.ensureRange({ start: Date.parse('2025-03-01T00:00:00Z'), end: Date.parse('2025-04-01T00:00:00Z') });

    const found: ReadonlyArray<EventRecord> = await sync.searchAccounts('dent');

    expect(found).toEqual([]);
    expect(titles((await bed.service.searchEvents('dent', bed.clock.now())).past)).toEqual(['2025-03-10 Dentist']);
  });

  it('places a series that ended long ago at its last occurrence, once', async (): Promise<void> => {
    server.add({
      type: 'seriesMaster',
      subject: 'Pottery class',
      start: graphTime('2024-01-08T18:00:00'),
      end: graphTime('2024-01-08T20:00:00'),
      originalStartTimeZone: 'GMT Standard Time',
      recurrence: {
        pattern: { type: 'weekly', interval: 1, daysOfWeek: ['monday'], firstDayOfWeek: 'monday' },
        range: { type: 'numbered', numberOfOccurrences: 4, startDate: '2024-01-08' },
      },
    });
    await sync.syncNow();

    const found: SearchEventsResult = await search('pottery');

    expect(titles(found.past)).toEqual(['2024-01-29 Pottery class']);
    expect(found.past[0]?.isRecurring).toBe(true);
  });

  it('passes over an account that is offline', async (): Promise<void> => {
    await sync.syncNow();
    server.isOffline = true;

    expect(await sync.searchAccounts('dentist')).toEqual([]);
  });

  it('passes over a server that takes too long', async (): Promise<void> => {
    start(new HangingSearchServer());
    await sync.syncNow();
    scheduler.tasks.splice(0);

    const searching: Promise<ReadonlyArray<EventRecord>> = sync.searchAccounts('dentist');
    await new Promise<void>((resolve: () => void): void => {
      setTimeout(resolve, 0);
    });
    scheduler.runAll();

    expect(await searching).toEqual([]);
  });

  it('answers nothing for a search a newer one overtook', async (): Promise<void> => {
    server.add({ subject: 'Dentist', start: graphTime('2025-03-10T09:00:00'), end: graphTime('2025-03-10T09:30:00') });
    await sync.syncNow();

    const older: Promise<ReadonlyArray<EventRecord>> = sync.searchAccounts('dentist');
    const newer: Promise<ReadonlyArray<EventRecord>> = sync.searchAccounts('dentist');

    expect(await older).toEqual([]);
    expect(await newer).toHaveLength(1);
  });

  it('does not ask about calendars that are switched off', async (): Promise<void> => {
    server.add({ subject: 'Dentist', start: graphTime('2025-03-10T09:00:00'), end: graphTime('2025-03-10T09:30:00') });
    await sync.syncNow();
    for (const calendar of await bed.calendars.list()) {
      await bed.calendars.save({ ...calendar, isVisible: false });
    }
    const asked: number = server.sent('GET').length;

    expect(await sync.searchAccounts('dentist')).toEqual([]);
    expect(server.sent('GET')).toHaveLength(asked);
  });
});

describe('CalendarSync.searchAccounts with Google', (): void => {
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

  it('asks Google’s search over the spans beyond the window, and shows a series once', async (): Promise<void> => {
    server.add({
      summary: 'Book club',
      description: 'Bring the novel',
      start: { dateTime: '2025-02-03T19:00:00Z', timeZone: 'Europe/London' },
      end: { dateTime: '2025-02-03T21:00:00Z', timeZone: 'Europe/London' },
      organizer: { email: 'ada@gmail.example', self: true },
      recurrence: ['RRULE:FREQ=WEEKLY;COUNT=3'],
    });
    await sync.syncNow();

    const found: SearchEventsResult = await bed.service.placeFound(await sync.searchAccounts('novel'), bed.clock.now());

    expect(titles(found.past)).toEqual(['2025-02-17 Book club']);
    const searches: ReadonlyArray<URL> = server
      .sent('GET')
      .map((request: HttpRequest): URL => new URL(request.url))
      .filter((url: URL): boolean => url.searchParams.get('q') !== null);
    expect(searches.map((url: URL): string | null => url.searchParams.get('q'))).toContain('novel');
    expect(searches.map((url: URL): string | null => url.searchParams.get('timeMax'))).toContain(
      '2026-09-21T09:00:00.000Z',
    );
  });
});

describe('CalendarSync.searchAccounts with a CalDAV server', (): void => {
  let bed: CalendarTestBed;
  let server: FakeCalDavServer;
  let sync: CalendarSync;

  beforeEach(async (): Promise<void> => {
    bed = await new CalendarTestBed([fastmail]).start();
    server = new FakeCalDavServer();
    const provider: CalDavCalendarProvider = new CalDavCalendarProvider(
      server,
      new FakeAccountDirectory([fastmail], new Map<AccountId, string>([[fastmail.id, 'app-password']])),
      bed.ids,
      (): string => 'Europe/London',
      new FixedServerSource(),
      CalendarSourceKind.CalDav,
    );
    sync = createTestSync(bed, new Map<AccountProvider, CalendarProvider>([[AccountProvider.CalDav, provider]]));
  });

  it('asks by title with a text-match, and leaves out what this computer keeps', async (): Promise<void> => {
    server.put('dinner.ics', icsObject('dinner@fastmail.example', 'Dinner with Sam', '20261127'));
    await sync.syncNow();
    server.put('old.ics', icsObject('old@fastmail.example', 'Dinner at the Ritz', '20240214'));

    const found: SearchEventsResult = await bed.service.placeFound(
      await sync.searchAccounts('dinner'),
      bed.clock.now(),
    );

    expect(titles(found.past)).toEqual(['2024-02-14 Dinner at the Ritz']);
    expect(found.upcoming).toEqual([]);
    expect(server.reports('<c:text-match>dinner</c:text-match>')).toHaveLength(2);
  });
});
