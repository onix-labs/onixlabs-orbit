import type { Account } from '@shared/accounts/account';
import type { AccountId } from '@shared/accounts/account-id';
import { AccountProvider } from '@shared/accounts/account-provider';
import { CalendarColor } from '@shared/calendar/models/calendar-color';
import type { CalendarEvent } from '@shared/calendar/models/calendar-event';
import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';
import { EditScope } from '@shared/calendar/models/edit-scope';
import { beforeEach, describe, expect, it } from 'vitest';

import type { CalendarProvider } from '../providers/calendar-provider';
import { CalDavCalendarProvider } from '../providers/caldav/caldav-calendar-provider';
import { ICloudServerSource } from '../providers/caldav/icloud-server-source';
import type { CalendarRecord } from '../storage/calendar-record';
import { CalendarTestBed } from '../testing/calendar-test-bed';
import { createTestSync } from '../testing/create-test-sync';
import { draftOfEvent } from '../testing/draft-of-event';
import { FakeAccountDirectory } from '../testing/fake-account-directory';
import { FakeCalDavServer } from '../testing/fake-caldav-server';
import { testAccounts } from '../testing/test-accounts';
import type { CalendarSync } from './calendar-sync';

const icloud: ReadonlyArray<Account> = testAccounts.slice(1, 2);

function object(uid: string, title: string, day: string, extra: ReadonlyArray<string> = []): string {
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `SUMMARY:${title}`,
    `DTSTART;TZID=Europe/London:${day}T190000`,
    `DTEND;TZID=Europe/London:${day}T200000`,
    ...extra,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

describe('CalendarSync with iCloud', (): void => {
  let bed: CalendarTestBed;
  let server: FakeCalDavServer;
  let sync: CalendarSync;

  beforeEach(async (): Promise<void> => {
    bed = await new CalendarTestBed(icloud).start();
    server = new FakeCalDavServer();
    const account: Account | undefined = icloud[0];
    const passwords: ReadonlyMap<AccountId, string> = new Map<AccountId, string>(
      account === undefined ? [] : [[account.id, 'abcd-efgh-ijkl-mnop']],
    );
    const provider: CalDavCalendarProvider = new CalDavCalendarProvider(
      server,
      new FakeAccountDirectory(icloud, passwords),
      bed.ids,
      (): string => 'Europe/London',
      new ICloudServerSource({ url: FakeCalDavServer.url, isTestServer: true }),
    );
    sync = createTestSync(bed, new Map<AccountProvider, CalendarProvider>([[AccountProvider.ICloud, provider]]));
  });

  async function titles(): Promise<ReadonlyArray<string>> {
    return (
      await bed.service.listOccurrences(Date.parse('2026-11-01T00:00:00Z'), Date.parse('2027-01-01T00:00:00Z'))
    ).map((occurrence: CalendarOccurrence): string => `${occurrence.start.slice(0, 10)} ${occurrence.title}`);
  }

  it('fetches only the objects that changed since the last sync token, deletions included', async (): Promise<void> => {
    server.put('dinner.ics', object('dinner@icloud.com', 'Dinner', '20261127'));
    server.put('piano.ics', object('piano@icloud.com', 'Piano', '20261124', ['RRULE:FREQ=WEEKLY;COUNT=2']));
    server.put('quiz.ics', object('quiz@icloud.com', 'Quiz', '20261125'));
    await sync.syncNow();
    expect(server.reports('calendar-query')).toHaveLength(1);

    server.put(
      'piano.ics',
      [
        object('piano@icloud.com', 'Piano', '20261124', ['RRULE:FREQ=WEEKLY;COUNT=2']).replace('END:VCALENDAR', ''),
        'BEGIN:VEVENT',
        'UID:piano@icloud.com',
        'RECURRENCE-ID;TZID=Europe/London:20261201T190000',
        'SUMMARY:Piano (exam)',
        'DTSTART;TZID=Europe/London:20261201T180000',
        'DTEND;TZID=Europe/London:20261201T190000',
        'END:VEVENT',
        'END:VCALENDAR',
      ].join('\r\n'),
    );
    server.remove('quiz.ics');
    await sync.syncNow();

    expect(server.reports('calendar-query')).toHaveLength(1);
    expect(server.reports('sync-collection')).toHaveLength(1);
    expect(server.reports('calendar-multiget')).toHaveLength(1);
    expect(server.reports('calendar-multiget')[0]?.body).toContain('piano.ics');
    expect(server.reports('calendar-multiget')[0]?.body).not.toContain('dinner.ics');
    expect(await titles()).toEqual(['2026-11-24 Piano', '2026-11-27 Dinner', '2026-12-01 Piano (exam)']);
  });

  it('reads the calendar whole from a server without sync tokens', async (): Promise<void> => {
    server.supportsSync = false;
    server.put('dinner.ics', object('dinner@icloud.com', 'Dinner', '20261127'));
    await sync.syncNow();
    server.put('dinner.ics', object('dinner@icloud.com', 'Dinner at Sam’s', '20261127'));

    await sync.syncNow();

    expect(server.reports('sync-collection')).toHaveLength(0);
    expect(server.reports('calendar-query')).toHaveLength(2);
    expect(await titles()).toEqual(['2026-11-27 Dinner at Sam’s']);
  });

  it('starts over whole when the server no longer knows the sync token', async (): Promise<void> => {
    server.put('dinner.ics', object('dinner@icloud.com', 'Dinner', '20261127'));
    await sync.syncNow();
    const calendar: CalendarRecord | undefined = (await bed.calendars.list()).find(
      (item: CalendarRecord): boolean => item.accountId !== undefined,
    );
    if (calendar === undefined) {
      throw new Error('No iCloud calendar.');
    }
    await bed.calendars.save({ ...calendar, syncToken: 'cd1:old\u0001not-a-token' });
    server.put('quiz.ics', object('quiz@icloud.com', 'Quiz', '20261125'));

    await sync.syncNow();

    expect(server.reports('sync-collection')).toHaveLength(1);
    expect(server.reports('calendar-query')).toHaveLength(2);
    expect(await titles()).toEqual(['2026-11-25 Quiz', '2026-11-27 Dinner']);
  });

  it('keeps the categories, privacy and both alarms iCloud has when only the title changes', async (): Promise<void> => {
    server.put(
      'review.ics',
      [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'BEGIN:VEVENT',
        'UID:review@icloud.com',
        'SUMMARY:Review',
        'DTSTART;TZID=Europe/London:20261126T100000',
        'DTEND;TZID=Europe/London:20261126T110000',
        'CATEGORIES:Work,Important',
        'CLASS:PRIVATE',
        'TRANSP:OPAQUE',
        'BEGIN:VALARM',
        'ACTION:DISPLAY',
        'TRIGGER:-PT10M',
        'DESCRIPTION:Soon',
        'END:VALARM',
        'BEGIN:VALARM',
        'ACTION:EMAIL',
        'TRIGGER:-P1D',
        'SUMMARY:Tomorrow',
        'DESCRIPTION:Tomorrow',
        'ATTENDEE:mailto:matthew@icloud.com',
        'END:VALARM',
        'END:VEVENT',
        'END:VCALENDAR',
      ].join('\r\n'),
    );
    await sync.syncNow();
    const [occurrence] = await bed.service.listOccurrences(
      Date.parse('2026-11-01T00:00:00Z'),
      Date.parse('2027-01-01T00:00:00Z'),
    );
    const event: CalendarEvent = await bed.service.getEvent(occurrence?.eventId ?? bed.ids.eventId());

    await bed.service.saveEvent({
      eventId: event.id,
      scope: EditScope.Series,
      draft: draftOfEvent(event, { title: 'Review (with Sam)' }),
    });
    await sync.syncNow();

    const written: string = (server.object('review.ics')?.ics ?? '').replace(/\r\n /g, '');
    expect(written).toContain('SUMMARY:Review (with Sam)');
    expect(written).toContain('CATEGORIES:Work,Important');
    expect(written).toContain('CLASS:PRIVATE');
    expect(written).toContain('TRANSP:OPAQUE');
    expect(written.match(/BEGIN:VALARM/g)).toHaveLength(2);
    expect(written).toContain('ACTION:EMAIL');
  });

  it('reads every alarm and writes the reminders set in Orbit beside the email one', async (): Promise<void> => {
    server.put(
      'flight.ics',
      object('flight@icloud.com', 'Flight', '20261126', [
        'BEGIN:VALARM',
        'ACTION:DISPLAY',
        'TRIGGER:-PT10M',
        'END:VALARM',
        'BEGIN:VALARM',
        'ACTION:AUDIO',
        'TRIGGER:-PT1H',
        'END:VALARM',
        'BEGIN:VALARM',
        'ACTION:EMAIL',
        'TRIGGER:-P2D',
        'SUMMARY:Soon',
        'DESCRIPTION:Soon',
        'ATTENDEE:mailto:matthew@icloud.com',
        'END:VALARM',
      ]),
    );
    await sync.syncNow();
    const [occurrence] = await bed.service.listOccurrences(
      Date.parse('2026-11-01T00:00:00Z'),
      Date.parse('2027-01-01T00:00:00Z'),
    );
    const event: CalendarEvent = await bed.service.getEvent(occurrence?.eventId ?? bed.ids.eventId());
    expect(event).toMatchObject({ reminderMinutes: 60, moreReminderMinutes: [10] });

    await bed.service.saveEvent({
      eventId: event.id,
      scope: EditScope.Series,
      draft: draftOfEvent(event, { reminderMinutes: 1440, moreReminderMinutes: [30, 5] }),
    });
    await sync.syncNow();

    const written: string = (server.object('flight.ics')?.ics ?? '').replace(/\r\n /g, '');
    expect(written.match(/BEGIN:VALARM/g)).toHaveLength(4);
    expect(written).toContain('ACTION:EMAIL');
    expect(written).toContain('TRIGGER:-P2D');
    expect(written).toContain('TRIGGER:-P1D');
    expect(written).toContain('TRIGGER:-PT30M');
    expect(written).toContain('TRIGGER:-PT5M');
    expect(written).not.toContain('TRIGGER:-PT1H');
  });

  it('reads categories and a colour, keeps a shade it only approximates, and writes changes', async (): Promise<void> => {
    server.put(
      'review.ics',
      object('review@icloud.com', 'Review', '20261126', [
        'CATEGORIES:Work,Q4\\, planning',
        'CATEGORIES:Important',
        'COLOR:tomato',
      ]),
    );
    await sync.syncNow();
    const [occurrence] = await bed.service.listOccurrences(
      Date.parse('2026-11-01T00:00:00Z'),
      Date.parse('2027-01-01T00:00:00Z'),
    );
    expect(occurrence).toMatchObject({ color: 'coral', categories: ['Work', 'Q4, planning', 'Important'] });
    const event: CalendarEvent = await bed.service.getEvent(occurrence?.eventId ?? bed.ids.eventId());

    await bed.service.saveEvent({
      eventId: event.id,
      scope: EditScope.Series,
      draft: draftOfEvent(event, { title: 'Review (with Sam)' }),
    });
    await sync.syncNow();
    let written: string = (server.object('review.ics')?.ics ?? '').replace(/\r\n /g, '');
    expect(written).toContain('COLOR:tomato');
    expect(written).toContain('CATEGORIES:Work,Q4\\, planning,Important');

    const changed: CalendarEvent = await bed.service.getEvent(event.id);
    await bed.service.saveEvent({
      eventId: event.id,
      scope: EditScope.Series,
      draft: draftOfEvent(changed, { categories: ['Home'], color: CalendarColor.Teal }),
    });
    await sync.syncNow();
    written = (server.object('review.ics')?.ics ?? '').replace(/\r\n /g, '');
    expect(written).toContain('CATEGORIES:Home');
    expect(written).not.toContain('Important');
    expect(written).toContain('COLOR:lightseagreen');
    expect(written).not.toContain('tomato');
  });
  it('reads formatted notes from X-ALT-DESC and writes them back beside the text', async (): Promise<void> => {
    server.put(
      'plan.ics',
      object('plan@icloud.com', 'Plan', '20261126', [
        'DESCRIPTION:Agenda',
        'X-ALT-DESC;FMTTYPE=text/html:<p><b>Agenda</b></p>',
      ]),
    );
    await sync.syncNow();
    const [occurrence] = await bed.service.listOccurrences(
      Date.parse('2026-11-01T00:00:00Z'),
      Date.parse('2027-01-01T00:00:00Z'),
    );
    const event: CalendarEvent = await bed.service.getEvent(occurrence?.eventId ?? bed.ids.eventId());
    expect(event).toMatchObject({ notes: 'Agenda', notesHtml: '<p><b>Agenda</b></p>' });

    await bed.service.saveEvent({
      eventId: event.id,
      scope: EditScope.Series,
      draft: draftOfEvent(event, { notes: 'Agenda, minutes', notesHtml: '<p><b>Agenda</b>, minutes</p>' }),
    });
    await sync.syncNow();

    const written: string = (server.object('plan.ics')?.ics ?? '').replace(/\r\n /g, '');
    expect(written).toContain('DESCRIPTION:Agenda\\, minutes');
    expect(written).toContain('X-ALT-DESC;FMTTYPE=text/html:<p><b>Agenda</b>\\, minutes</p>');
    expect(written.match(/X-ALT-DESC/g)).toHaveLength(1);
  });
  it('lists files kept inside an event and linked from it, opens their bytes, and keeps them on edit', async (): Promise<void> => {
    server.put(
      'trip.ics',
      object('trip@icloud.com', 'Trip', '20261126', [
        `ATTACH;VALUE=BINARY;ENCODING=BASE64;FMTTYPE=application/pdf;X-FILENAME=Ticket.pdf:${Buffer.from('%PDF-1.7 ticket').toString('base64')}`,
        'ATTACH;FMTTYPE=image/jpeg;SIZE=2048;MANAGED-ID=1:https://p01-content.icloud.com/x/Map.jpg',
        'ATTACH:javascript:alert(1)',
      ]),
    );
    await sync.syncNow();
    const [occurrence] = await bed.service.listOccurrences(
      Date.parse('2026-11-01T00:00:00Z'),
      Date.parse('2027-01-01T00:00:00Z'),
    );
    const event: CalendarEvent = await bed.service.getEvent(occurrence?.eventId ?? bed.ids.eventId());
    expect(await sync.listAttachments(event.id)).toEqual([
      { id: 'ics-0', name: 'Ticket.pdf', contentType: 'application/pdf', size: 15 },
      {
        id: 'ics-1',
        name: 'Map.jpg',
        contentType: 'image/jpeg',
        size: 2048,
        url: 'https://p01-content.icloud.com/x/Map.jpg',
      },
    ]);
    expect(new TextDecoder().decode(await sync.fetchAttachment(event.id, 'ics-0'))).toBe('%PDF-1.7 ticket');
    expect(await sync.fetchAttachment(event.id, 'ics-1')).toBeUndefined();

    await bed.service.saveEvent({
      eventId: event.id,
      scope: EditScope.Series,
      draft: draftOfEvent(event, { title: 'Trip to Lisbon' }),
    });
    await sync.syncNow();
    const written: string = (server.object('trip.ics')?.ics ?? '').replace(/\r\n /g, '');
    expect(written.match(/^ATTACH/gm)).toHaveLength(3);
    expect(written).toContain('X-FILENAME=Ticket.pdf');
  });
});
