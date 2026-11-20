import { CalendarSourceKind } from '@shared/calendar/models/calendar-source-kind';
import type { CalendarEvent } from '@shared/calendar/models/calendar-event';
import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';
import type { CalendarSummary } from '@shared/calendar/models/calendar-summary';
import { CalendarColor } from '@shared/calendar/models/calendar-color';
import { EditScope } from '@shared/calendar/models/edit-scope';
import { InvitationResponse } from '@shared/calendar/models/invitation-response';
import { RecurrenceFrequency } from '@shared/calendar/models/recurrence-frequency';
import { ResponseStatus } from '@shared/calendar/models/response-status';
import type { FreeSlot } from '@shared/calendar/requests/free-slot';
import type { RespondResult } from '@shared/calendar/requests/respond-result';
import { Weekday } from '@shared/calendar/time/weekday';
import { beforeEach, describe, expect, it } from 'vitest';

import type { ImportInvitationResult } from './import-invitation-result';
import type { CalendarRecord } from './storage/calendar-record';
import type { OutboxEntry } from './storage/outbox-entry';
import { OutboxOperation } from './storage/outbox-operation';
import { SyncState } from './storage/sync-state';
import { CalendarTestBed } from './testing/calendar-test-bed';
import { draftOf } from './testing/draft-of';
import { testAccounts } from './testing/test-accounts';

const invitation: string = [
  'BEGIN:VCALENDAR',
  'METHOD:REQUEST',
  'BEGIN:VEVENT',
  'UID:board-meeting@contoso.com',
  'SUMMARY:Board meeting',
  'DTSTART:20261125T140000Z',
  'DTEND:20261125T150000Z',
  'ORGANIZER;CN=Alex:mailto:alex@contoso.com',
  'ATTENDEE;PARTSTAT=NEEDS-ACTION:mailto:matthew@outlook.com',
  'END:VEVENT',
  'END:VCALENDAR',
].join('\r\n');

function range(start: string, end: string): readonly [number, number] {
  return [Date.parse(start), Date.parse(end)];
}

describe('CalendarService', (): void => {
  let bed: CalendarTestBed;
  let local: CalendarRecord;

  beforeEach(async (): Promise<void> => {
    bed = await new CalendarTestBed(testAccounts).start();
    local = await bed.service.ensureLocalCalendar();
  });

  it("always has a calendar of Orbit's own", async (): Promise<void> => {
    const calendars: ReadonlyArray<CalendarSummary> = await bed.service.listCalendars();
    expect(calendars).toMatchObject([{ name: 'Orbit', source: CalendarSourceKind.Local, isReadOnly: false }]);
    expect((await bed.service.ensureLocalCalendar()).id).toBe(local.id);
  });

  it('saves an event to a local calendar without queueing anything', async (): Promise<void> => {
    const event: CalendarEvent = await bed.service.saveEvent({ scope: EditScope.Series, draft: draftOf(local.id) });
    const [start, end] = range('2026-11-24T00:00:00Z', '2026-11-25T00:00:00Z');
    const occurrences: ReadonlyArray<CalendarOccurrence> = await bed.service.listOccurrences(start, end);
    expect(occurrences).toMatchObject([{ eventId: event.id, title: 'Dentist', color: CalendarColor.Blue }]);
    expect(event.uid).toMatch(/@orbit\.onixlabs\.io$/);
    expect(await bed.outbox.count()).toBe(0);
    expect(bed.changes).toContain('event');
  });

  it('changes one occurrence of a series, and deletes another', async (): Promise<void> => {
    const series: CalendarEvent = await bed.service.saveEvent({
      scope: EditScope.Series,
      draft: draftOf(local.id, {
        title: 'Standup',
        start: '2026-11-23T09:30:00.000Z',
        end: '2026-11-23T09:45:00.000Z',
        recurrence: {
          frequency: RecurrenceFrequency.Daily,
          interval: 1,
          count: 5,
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
      occurrenceStart: '2026-11-24T09:30:00.000Z',
      draft: draftOf(local.id, {
        title: 'Standup (late)',
        start: '2026-11-24T11:00:00.000Z',
        end: '2026-11-24T11:15:00.000Z',
      }),
    });
    await bed.service.deleteEvent({
      eventId: series.id,
      scope: EditScope.Occurrence,
      occurrenceStart: '2026-11-25T09:30:00.000Z',
    });
    const [start, end] = range('2026-11-23T00:00:00Z', '2026-12-01T00:00:00Z');
    const titles: ReadonlyArray<string> = (await bed.service.listOccurrences(start, end)).map(
      (occurrence: CalendarOccurrence): string => `${occurrence.title} ${occurrence.start.slice(0, 16)}`,
    );
    expect(titles).toEqual([
      'Standup 2026-11-23T09:30',
      'Standup (late) 2026-11-24T11:00',
      'Standup 2026-11-26T09:30',
      'Standup 2026-11-27T09:30',
    ]);
  });

  it('queues changes to an account calendar and asks the sync to send them', async (): Promise<void> => {
    const outlook: CalendarRecord = {
      id: bed.ids.calendarId(),
      source: CalendarSourceKind.Microsoft,
      accountId: testAccounts[0]?.id,
      remoteId: 'AAMk-calendar',
      name: 'Calendar',
      color: CalendarColor.Teal,
      isVisible: true,
      isReadOnly: false,
      sortOrder: 1,
    };
    await bed.calendars.save(outlook);
    const event: CalendarEvent = await bed.service.saveEvent({
      scope: EditScope.Series,
      draft: draftOf(outlook.id, { attendees: [{ email: 'Sam@Contoso.com', name: 'Sam', isOptional: false }] }),
    });
    await bed.service.saveEvent({
      eventId: event.id,
      scope: EditScope.Series,
      draft: draftOf(outlook.id, { title: 'Moved' }),
    });
    const queued: ReadonlyArray<OutboxEntry> = await bed.outbox.forCalendar(outlook.id);
    expect(queued.map((entry: OutboxEntry): OutboxOperation => entry.operation)).toEqual([OutboxOperation.Create]);
    expect(bed.syncRequests).toBe(2);
    expect(event.organizer).toEqual({ email: 'matthew@outlook.com', name: 'Matthew Layton' });
    expect(event.attendees).toEqual([
      { email: 'sam@contoso.com', name: 'Sam', isOptional: false, response: ResponseStatus.NeedsAction },
    ]);
    expect((await bed.events.get(event.id))?.syncState).toBe(SyncState.Pending);
    await bed.service.deleteEvent({ eventId: event.id, scope: EditScope.Series });
    expect(await bed.outbox.count()).toBe(0);
  });

  it('never imports a guest list into an account calendar', async (): Promise<void> => {
    const outlook: CalendarRecord = {
      id: bed.ids.calendarId(),
      source: CalendarSourceKind.Microsoft,
      accountId: testAccounts[0]?.id,
      remoteId: 'AAMk-calendar',
      name: 'Calendar',
      color: CalendarColor.Teal,
      isVisible: true,
      isReadOnly: false,
      sortOrder: 1,
    };
    await bed.calendars.save(outlook);
    await bed.service.importIcs(outlook.id, invitation);
    const imported: ReadonlyArray<CalendarEvent> = (await bed.events.inCalendar(outlook.id)).map(
      (record: Awaited<ReturnType<typeof bed.events.inCalendar>>[number]): CalendarEvent => record.event,
    );
    expect(imported).toMatchObject([{ title: 'Board meeting', attendees: [], isInvitation: false }]);
    expect(imported[0]?.organizer).toBeUndefined();
    expect(await bed.outbox.count()).toBe(1);
  });

  it('refuses to change a read-only calendar', async (): Promise<void> => {
    const subscription: CalendarRecord = await bed.service.addSubscription(
      'https://example.com/holidays.ics',
      'Holidays',
      CalendarColor.Green,
    );
    await expect(bed.service.saveEvent({ scope: EditScope.Series, draft: draftOf(subscription.id) })).rejects.toThrow(
      'read-only',
    );
  });

  it('imports and exports .ics files', async (): Promise<void> => {
    const text: string = [
      'BEGIN:VCALENDAR',
      'BEGIN:VEVENT',
      'UID:a',
      'SUMMARY:One',
      'DTSTART;VALUE=DATE:20261201',
      'END:VEVENT',
      'BEGIN:VEVENT',
      'UID:b',
      'SUMMARY:Two',
      'DTSTART:20261202T100000Z',
      'DTEND:20261202T110000Z',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');
    expect(await bed.service.importIcs(local.id, text)).toEqual({ added: 2, updated: 0, skipped: 0 });
    expect(await bed.service.importIcs(local.id, text)).toEqual({ added: 0, updated: 2, skipped: 0 });
    const exported: string = (await bed.service.exportIcs(local.id)).text;
    expect(exported).toContain('X-WR-CALNAME:Orbit');
    expect(exported).toContain('DTSTART;VALUE=DATE:20261201');
    expect(exported).toContain('UID:b');
  });

  it('imports an invitation once, wherever else it already is', async (): Promise<void> => {
    const first: ImportInvitationResult = await bed.service.importInvitation(invitation);
    const second: ImportInvitationResult = await bed.service.importInvitation(invitation);
    expect(first).toMatchObject({ isNew: true, event: { isInvitation: true, myResponse: ResponseStatus.NeedsAction } });
    expect(second).toMatchObject({ isNew: false, event: { id: first.event?.id } });
    expect(await bed.notices.markInvitationSeen('board-meeting@contoso.com')).toBe(false);
    const cancelled: ImportInvitationResult = await bed.service.importInvitation(
      invitation.replace('METHOD:REQUEST', 'METHOD:CANCEL'),
    );
    expect(cancelled.isCancelled).toBe(true);
    expect(await bed.events.findByUid('board-meeting@contoso.com')).toEqual([]);
  });

  it('answers an invitation kept only in Orbit with a reply for mail to send', async (): Promise<void> => {
    const imported: ImportInvitationResult = await bed.service.importInvitation(invitation);
    const eventId: CalendarEvent['id'] | undefined = imported.event?.id;
    if (eventId === undefined) {
      throw new Error('Not imported.');
    }
    const result: RespondResult = await bed.service.respond({ eventId, response: InvitationResponse.Tentative });
    expect(result.event.myResponse).toBe(ResponseStatus.Tentative);
    expect(result.replyTo).toBe('alex@contoso.com');
    expect(result.replyIcs?.replace(/\r\n /g, '')).toContain('PARTSTAT=TENTATIVE');
    expect(result.replyIcs).toContain('METHOD:REPLY');
    expect((await bed.service.pendingInvitations(bed.clock.now())).length).toBe(0);
  });

  it('finds free time inside working hours', async (): Promise<void> => {
    await bed.service.saveEvent({
      scope: EditScope.Series,
      draft: draftOf(local.id, { start: '2026-11-24T10:00:00.000Z', end: '2026-11-24T11:30:00.000Z' }),
    });
    const slots: ReadonlyArray<FreeSlot> = await bed.service.findFreeTime({
      start: '2026-11-24T00:00:00Z',
      end: '2026-11-25T00:00:00Z',
      durationMinutes: 60,
      workingHoursOnly: true,
    });
    expect(slots).toEqual([
      { start: '2026-11-24T09:00:00.000Z', end: '2026-11-24T10:00:00.000Z' },
      { start: '2026-11-24T11:30:00.000Z', end: '2026-11-24T17:30:00.000Z' },
    ]);
  });

  it('works with no account directory', async (): Promise<void> => {
    const alone: CalendarTestBed = await new CalendarTestBed([], false).start();
    expect(alone.accounts.isAvailable).toBe(false);
    expect(await alone.service.listCalendars()).toEqual([]);
    await alone.service.ensureLocalCalendar();
    expect(await alone.service.listCalendars()).toHaveLength(1);
  });

  it('keeps a default calendar it can write to', async (): Promise<void> => {
    const work: CalendarSummary = await bed.service.createCalendar('Work', CalendarColor.Violet);
    await bed.service.updateSettings({ ...bed.service.settings(), defaultCalendarId: work.id });
    expect(await bed.service.defaultCalendarId()).toBe(work.id);
    await bed.service.deleteCalendar(work.id);
    expect(await bed.service.defaultCalendarId()).toBe(local.id);
    await expect(bed.service.deleteCalendar(local.id)).rejects.toThrow('at least one');
  });
});
