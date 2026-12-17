import type { Account } from '@shared/accounts/account';
import { AccountCapability } from '@shared/accounts/account-capability';
import type { AccountId } from '@shared/accounts/account-id';
import { AccountProvider } from '@shared/accounts/account-provider';
import { isAccountId } from '@shared/accounts/is-account-id';
import type { CalDavServerSettings } from '@shared/calendar/caldav/caldav-server-settings';
import type { CalendarEvent } from '@shared/calendar/models/calendar-event';
import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';
import { CalendarSourceKind } from '@shared/calendar/models/calendar-source-kind';
import { EditScope } from '@shared/calendar/models/edit-scope';
import { beforeEach, describe, expect, it } from 'vitest';

import type { HttpRequest } from '../http/http-request';
import type { CalendarProvider } from '../providers/calendar-provider';
import { CalDavCalendarProvider } from '../providers/caldav/caldav-calendar-provider';
import type { CalDavServer } from '../providers/caldav/caldav-server';
import { calDavServerOf } from '../providers/caldav/caldav-server-of';
import { CalDavServerSource } from '../providers/caldav/caldav-server-source';
import type { CalendarRecord } from '../storage/calendar-record';
import { CalendarTestBed } from '../testing/calendar-test-bed';
import { createTestSync } from '../testing/create-test-sync';
import { draftOfEvent } from '../testing/draft-of-event';
import { FakeAccountDirectory } from '../testing/fake-account-directory';
import { FakeCalDavServer } from '../testing/fake-caldav-server';
import type { CalendarSync } from './calendar-sync';

function accountId(value: string): AccountId {
  if (!isAccountId(value)) {
    throw new Error('Not an account id.');
  }
  return value;
}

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

function object(uid: string, title: string, day: string): string {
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

describe('CalendarSync with another CalDAV server', (): void => {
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

  async function titles(): Promise<ReadonlyArray<string>> {
    return (
      await bed.service.listOccurrences(Date.parse('2026-11-01T00:00:00Z'), Date.parse('2027-01-01T00:00:00Z'))
    ).map((occurrence: CalendarOccurrence): string => `${occurrence.start.slice(0, 10)} ${occurrence.title}`);
  }

  it('shows the calendars and events of an account that is not iCloud, signed in with its own user name', async (): Promise<void> => {
    server.put('dinner.ics', object('dinner@fastmail.example', 'Dinner', '20261127'));

    await sync.syncNow();

    const calendars: ReadonlyArray<CalendarRecord> = (await bed.calendars.list()).filter(
      (calendar: CalendarRecord): boolean => calendar.accountId === fastmail.id,
    );
    expect(calendars.map((calendar: CalendarRecord): CalendarSourceKind => calendar.source)).toEqual([
      CalendarSourceKind.CalDav,
    ]);
    expect(await titles()).toEqual(['2026-11-27 Dinner']);
    const expected: string = `Basic ${Buffer.from('ada:app-password', 'utf8').toString('base64')}`;
    expect(
      server.requests.every((request: HttpRequest): boolean => request.headers['Authorization'] === expected),
    ).toBe(true);
  });

  it('writes a change back to that server', async (): Promise<void> => {
    server.put('dinner.ics', object('dinner@fastmail.example', 'Dinner', '20261127'));
    await sync.syncNow();
    const [occurrence] = await bed.service.listOccurrences(
      Date.parse('2026-11-01T00:00:00Z'),
      Date.parse('2027-01-01T00:00:00Z'),
    );
    const event: CalendarEvent = await bed.service.getEvent(occurrence?.eventId ?? bed.ids.eventId());

    await bed.service.saveEvent({
      eventId: event.id,
      scope: EditScope.Series,
      draft: draftOfEvent(event, { title: 'Dinner at Sam’s' }),
    });
    await sync.syncNow();

    expect(server.object('dinner.ics')?.ics).toContain('SUMMARY:Dinner at Sam’s');
  });

  describe('undoing a change to a series already sent', (): void => {
    const weekly: string = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'BEGIN:VEVENT',
      'UID:club@fastmail.example',
      'SUMMARY:Book club',
      'DTSTART;TZID=Europe/London:20261106T190000',
      'DTEND;TZID=Europe/London:20261106T200000',
      'RRULE:FREQ=WEEKLY;COUNT=4',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');

    async function series(): Promise<CalendarEvent> {
      server.put('club.ics', weekly);
      await sync.syncNow();
      const [first] = await bed.service.listOccurrences(
        Date.parse('2026-11-01T00:00:00Z'),
        Date.parse('2027-01-01T00:00:00Z'),
      );
      return bed.service.getEvent(first?.eventId ?? bed.ids.eventId());
    }

    const asItWas: ReadonlyArray<string> = [
      '2026-11-06 Book club',
      '2026-11-13 Book club',
      '2026-11-20 Book club',
      '2026-11-27 Book club',
    ];

    function puts(): ReadonlyArray<HttpRequest> {
      return server.requests.filter((request: HttpRequest): boolean => request.method === 'PUT');
    }

    it('writes the series back without the changed date', async (): Promise<void> => {
      const event: CalendarEvent = await series();
      const keptId: string | undefined = await bed.service.keepSeries(event.id);
      const changed: CalendarEvent = await bed.service.saveEvent({
        eventId: event.id,
        scope: EditScope.Occurrence,
        occurrenceStart: '2026-11-13T19:00:00.000Z',
        draft: draftOfEvent(event, {
          title: 'Book club (at Sam’s)',
          start: '2026-11-13T19:00:00.000Z',
          end: '2026-11-13T20:00:00.000Z',
        }),
      });
      await sync.syncNow();
      expect(server.object('club.ics')?.ics).toContain('RECURRENCE-ID');

      await bed.service.restoreSeries(keptId ?? '', changed.id);
      await sync.syncNow();

      expect(server.object('club.ics')?.ics).not.toContain('RECURRENCE-ID');
      expect(server.object('club.ics')?.ics).not.toContain('at Sam’s');
      expect(await titles()).toEqual(asItWas);
    });

    it('writes back the dates "this and following" took away, and deletes the series split off', async (): Promise<void> => {
      const event: CalendarEvent = await series();
      const keptId: string | undefined = await bed.service.keepSeries(event.id);
      const split: CalendarEvent = await bed.service.saveEvent({
        eventId: event.id,
        scope: EditScope.Following,
        occurrenceStart: '2026-11-20T19:00:00.000Z',
        draft: draftOfEvent(event, {
          title: 'Book club (new room)',
          start: '2026-11-20T19:00:00.000Z',
          end: '2026-11-20T20:00:00.000Z',
        }),
      });
      await sync.syncNow();
      const created: HttpRequest | undefined = puts().find((request: HttpRequest): boolean =>
        (request.body ?? '').includes('new room'),
      );
      expect(created).toBeDefined();

      await bed.service.restoreSeries(keptId ?? '', split.id);
      await sync.syncNow();

      expect(server.object('club.ics')?.ics).toContain('RRULE:FREQ=WEEKLY;COUNT=4');
      expect(
        server.requests.some(
          (request: HttpRequest): boolean => request.method === 'DELETE' && request.url === created?.url,
        ),
      ).toBe(true);
      expect(await titles()).toEqual(asItWas);
    });

    it('makes a deleted series again', async (): Promise<void> => {
      const event: CalendarEvent = await series();
      const keptId: string | undefined = await bed.service.keepSeries(event.id);
      await bed.service.deleteEvent({ eventId: event.id, scope: EditScope.Series });
      await sync.syncNow();
      expect(server.object('club.ics')).toBeUndefined();

      await bed.service.restoreSeries(keptId ?? '');
      await sync.syncNow();

      expect(puts().at(-1)?.body).toContain('RRULE:FREQ=WEEKLY;COUNT=4');
      expect(puts().at(-1)?.headers['If-None-Match']).toBe('*');
      expect(await titles()).toEqual(asItWas);
    });

    it('never sends a deletion taken back before it was sent', async (): Promise<void> => {
      const event: CalendarEvent = await series();
      const keptId: string | undefined = await bed.service.keepSeries(event.id);
      await bed.service.deleteEvent({ eventId: event.id, scope: EditScope.Series });

      await bed.service.restoreSeries(keptId ?? '');
      await sync.syncNow();

      expect(server.requests.some((request: HttpRequest): boolean => request.method === 'DELETE')).toBe(false);
      expect(server.object('club.ics')?.ics).toContain('RRULE:FREQ=WEEKLY;COUNT=4');
      expect(await titles()).toEqual(asItWas);
    });
  });
});
