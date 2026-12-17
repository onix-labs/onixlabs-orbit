import { mkdtemp, readdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { Account } from '@shared/accounts/account';
import { AccountProvider } from '@shared/accounts/account-provider';
import type { StagedEventFile } from '@shared/calendar/files/staged-event-file';
import type { CalendarEvent } from '@shared/calendar/models/calendar-event';
import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';
import type { CalendarSummary } from '@shared/calendar/models/calendar-summary';
import { EditScope } from '@shared/calendar/models/edit-scope';
import type { UnsentChange } from '@shared/calendar/models/unsent-change';
import { beforeEach, describe, expect, it } from 'vitest';

import type { HttpRequest } from '../http/http-request';
import type { CalendarProvider } from '../providers/calendar-provider';
import { GraphCalendarProvider } from '../providers/graph/graph-calendar-provider';
import type { OutboxEntry } from '../storage/outbox-entry';
import { CalendarTestBed } from '../testing/calendar-test-bed';
import { createTestSync } from '../testing/create-test-sync';
import { draftOf } from '../testing/draft-of';
import { draftOfEvent } from '../testing/draft-of-event';
import { FakeGraphServer } from '../testing/fake-graph-server';
import { testAccounts } from '../testing/test-accounts';
import type { CalendarSync } from './calendar-sync';

const outlook: ReadonlyArray<Account> = testAccounts.slice(0, 1);
const base: string = 'https://graph.microsoft.com/v1.0';
const weekly: Record<string, unknown> = {
  pattern: { type: 'weekly', interval: 1, daysOfWeek: ['monday'], firstDayOfWeek: 'monday' },
  range: { type: 'numbered', numberOfOccurrences: 4, startDate: '2026-11-23', recurrenceTimeZone: 'UTC' },
};

function bodyOf(request: HttpRequest | undefined): Record<string, unknown> {
  const body: unknown = JSON.parse(request?.body ?? '{}');
  return typeof body === 'object' && body !== null ? Object.fromEntries(Object.entries(body)) : {};
}

function patterned(size: number): Uint8Array {
  return Uint8Array.from({ length: size }, (_value: unknown, index: number): number => index % 251);
}

describe('CalendarSync adding and removing files on Outlook events', (): void => {
  let bed: CalendarTestBed;
  let server: FakeGraphServer;
  let sync: CalendarSync;

  beforeEach(async (): Promise<void> => {
    bed = await new CalendarTestBed(outlook).start();
    server = new FakeGraphServer();
    const provider: GraphCalendarProvider = new GraphCalendarProvider(server, bed.directory, (): string => 'UTC');
    sync = createTestSync(bed, new Map<AccountProvider, CalendarProvider>([[AccountProvider.Microsoft, provider]]));
  });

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

  async function firstEvent(): Promise<CalendarEvent> {
    const [occurrence] = await occurrences();
    if (occurrence === undefined) {
      throw new Error('No event.');
    }
    return bed.service.getEvent(occurrence.eventId);
  }

  async function dropped(name: string, bytes: Uint8Array): Promise<StagedEventFile> {
    const file: StagedEventFile = await bed.files.begin({ name, contentType: 'text/plain', size: bytes.byteLength });
    await bed.files.append(file.id, bytes);
    return file;
  }

  async function chosen(name: string, bytes: Uint8Array): Promise<StagedEventFile> {
    const folder: string = await mkdtemp(join(tmpdir(), 'orbit-chosen-'));
    const path: string = join(folder, name);
    await writeFile(path, bytes);
    const file: StagedEventFile | undefined = await bed.files.addCopy(path);
    if (file === undefined) {
      throw new Error('The file was refused.');
    }
    return file;
  }

  it('creates a new event first, then adds a small file to it in one request', async (): Promise<void> => {
    await sync.syncNow();
    const calendar: CalendarSummary = await accountCalendar();
    const file: StagedEventFile = await dropped('Agenda.txt', new TextEncoder().encode('1. Welcome'));

    const event: CalendarEvent = await bed.service.saveEvent({
      scope: EditScope.Series,
      draft: draftOf(calendar.id, { title: 'Kick-off' }),
      attachments: { add: [file.id], remove: [] },
    });
    await sync.syncNow();

    const posts: ReadonlyArray<HttpRequest> = server.sent('POST');
    expect(posts.map((request: HttpRequest): string => request.url)).toEqual([
      `${base}/me/calendars/${server.calendarId}/events`,
      `${base}/me/events/${server.lastId()}/attachments`,
    ]);
    expect(bodyOf(posts[1])).toEqual({
      '@odata.type': '#microsoft.graph.fileAttachment',
      name: 'Agenda.txt',
      contentType: 'text/plain',
      contentBytes: Buffer.from('1. Welcome').toString('base64'),
    });
    expect((await bed.service.getEvent(event.id)).hasAttachments).toBe(true);
    expect(await sync.listAttachments(event.id)).toEqual([
      { id: 'ATT-1', name: 'Agenda.txt', contentType: 'text/plain', size: 10 },
    ]);
  });

  it('sends a larger file in pieces through an upload session, without the account’s token', async (): Promise<void> => {
    const id: string = server.add({
      subject: 'Board meeting',
      start: { dateTime: '2026-11-25T14:00:00.0000000', timeZone: 'UTC' },
      end: { dateTime: '2026-11-25T15:00:00.0000000', timeZone: 'UTC' },
    });
    await sync.syncNow();
    const event: CalendarEvent = await firstEvent();
    const bytes: Uint8Array = patterned(5 * 1024 * 1024 + 7);
    const file: StagedEventFile = await chosen('Report.pdf', bytes);
    expect(file).toMatchObject({ name: 'Report.pdf', contentType: 'application/pdf', size: bytes.byteLength });

    await bed.service.saveEvent({
      eventId: event.id,
      scope: EditScope.Series,
      draft: draftOfEvent(event),
      attachments: { add: [file.id], remove: [] },
    });
    await sync.syncNow();

    expect(bodyOf(server.sent('POST')[0])).toEqual({
      AttachmentItem: {
        attachmentType: 'file',
        name: 'Report.pdf',
        size: bytes.byteLength,
        contentType: 'application/pdf',
      },
    });
    const puts: ReadonlyArray<HttpRequest> = server.sent('PUT');
    expect(puts.map((request: HttpRequest): string | undefined => request.headers['Content-Range'])).toEqual([
      `bytes 0-3276799/${String(bytes.byteLength)}`,
      `bytes 3276800-${String(bytes.byteLength - 1)}/${String(bytes.byteLength)}`,
    ]);
    expect(puts.every((request: HttpRequest): boolean => request.headers['Authorization'] === undefined)).toBe(true);
    const [kept] = server.attachmentsOf(id);
    expect(Buffer.from(String(kept?.['contentBytes']), 'base64').equals(Buffer.from(bytes))).toBe(true);
    // Once sent, Orbit's copy goes; nothing of it is left waiting.
    await expect(bed.files.read(file.id, 0, 10)).rejects.toThrow('no longer there');
  });

  it('removes a file the user took off the event', async (): Promise<void> => {
    const id: string = server.add({
      subject: 'Review',
      start: { dateTime: '2026-11-25T14:00:00.0000000', timeZone: 'UTC' },
      end: { dateTime: '2026-11-25T15:00:00.0000000', timeZone: 'UTC' },
    });
    server.attach(id, { name: 'Old.txt', contentType: 'text/plain', size: 3, contentBytes: 'YWJj' });
    await sync.syncNow();
    const event: CalendarEvent = await firstEvent();
    const [listed] = await sync.listAttachments(event.id);
    if (listed === undefined) {
      throw new Error('No attachment listed.');
    }

    await bed.service.saveEvent({
      eventId: event.id,
      scope: EditScope.Series,
      draft: draftOfEvent(event),
      attachments: { add: [], remove: [listed] },
    });
    await sync.syncNow();

    expect(server.sent('DELETE').map((request: HttpRequest): string => request.url)).toEqual([
      `${base}/me/events/${id}/attachments/${listed.id}`,
    ]);
    expect(server.attachmentsOf(id)).toEqual([]);
    expect((await bed.service.getEvent(event.id)).hasAttachments).not.toBe(true);
  });

  it('adds a file to a whole series from one of its dates, and refuses it for that date alone', async (): Promise<void> => {
    const seriesId: string = server.add({
      type: 'seriesMaster',
      subject: 'Team sync',
      start: { dateTime: '2026-11-23T10:00:00.0000000', timeZone: 'UTC' },
      end: { dateTime: '2026-11-23T10:30:00.0000000', timeZone: 'UTC' },
      recurrence: weekly,
    });
    await sync.syncNow();
    const second: CalendarEvent = await bed.service.getEvent((await occurrences())[1]?.eventId ?? bed.ids.eventId());
    const file: StagedEventFile = await dropped('Notes.txt', new TextEncoder().encode('notes'));

    await expect(
      bed.service.saveEvent({
        eventId: second.id,
        scope: EditScope.Occurrence,
        draft: draftOfEvent(second),
        attachments: { add: [file.id], remove: [] },
      }),
    ).rejects.toThrow('whole series');
    await bed.service.saveEvent({
      eventId: second.id,
      scope: EditScope.Series,
      draft: draftOfEvent(second),
      attachments: { add: [file.id], remove: [] },
    });
    await sync.syncNow();

    expect(server.sent('POST')[0]?.url).toBe(`${base}/me/events/${seriesId}/attachments`);
    expect(server.attachmentsOf(seriesId)).toHaveLength(1);
    expect(await sync.listAttachments(second.id)).toHaveLength(1);
  });

  it('removes a series’ file found by name and size when the date listed its own id', async (): Promise<void> => {
    const seriesId: string = server.add({
      type: 'seriesMaster',
      subject: 'Team sync',
      start: { dateTime: '2026-11-23T10:00:00.0000000', timeZone: 'UTC' },
      end: { dateTime: '2026-11-23T10:30:00.0000000', timeZone: 'UTC' },
      recurrence: weekly,
    });
    server.attach(seriesId, { name: 'Plan.txt', contentType: 'text/plain', size: 4, contentBytes: 'cGxhbg==' });
    await sync.syncNow();
    const first: CalendarEvent = await firstEvent();

    await bed.service.saveEvent({
      eventId: first.id,
      scope: EditScope.Series,
      draft: draftOfEvent(first),
      attachments: { add: [], remove: [{ id: 'OCCURRENCE-ATT', name: 'Plan.txt', contentType: '', size: 4 }] },
    });
    await sync.syncNow();

    expect(server.sent('DELETE').map((request: HttpRequest): string => request.url)).toEqual([
      `${base}/me/events/${seriesId}/attachments/ATT-1`,
    ]);
  });

  it('waits while offline and sends the event and its file together when back', async (): Promise<void> => {
    await sync.syncNow();
    const calendar: CalendarSummary = await accountCalendar();
    const file: StagedEventFile = await dropped('Map.txt', new TextEncoder().encode('north'));
    server.isOffline = true;

    await bed.service.saveEvent({
      scope: EditScope.Series,
      draft: draftOf(calendar.id, { title: 'Walk' }),
      attachments: { add: [file.id], remove: [] },
    });
    await sync.syncNow();
    expect(await bed.outbox.count()).toBe(2);

    server.isOffline = false;
    await sync.syncNow();

    expect(await bed.outbox.count()).toBe(0);
    expect(server.attachmentsOf(server.lastId())).toHaveLength(1);
  });

  it('sets a file aside as not sent, without retrying, when its copy has gone', async (): Promise<void> => {
    await sync.syncNow();
    const calendar: CalendarSummary = await accountCalendar();
    const file: StagedEventFile = await dropped('Gone.txt', new TextEncoder().encode('gone'));
    await bed.service.saveEvent({
      scope: EditScope.Series,
      draft: draftOf(calendar.id, { title: 'Lunch' }),
      attachments: { add: [file.id], remove: [] },
    });
    await bed.files.remove(file.id);

    await sync.syncNow();

    const unsent: ReadonlyArray<UnsentChange> = await bed.service.listUnsent();
    expect(unsent.map((change: UnsentChange): string => change.summary)).toEqual(['Added a file to “Lunch”']);
    expect(await bed.outbox.count()).toBe(0);
  });

  it('refuses files for calendars other than Outlook, and files no longer waiting', async (): Promise<void> => {
    const local: CalendarSummary | undefined = (await bed.service.listCalendars()).find(
      (calendar: CalendarSummary): boolean => calendar.accountId === undefined,
    );
    const file: StagedEventFile = await dropped('a.txt', new TextEncoder().encode('a'));
    await expect(
      bed.service.saveEvent({
        scope: EditScope.Series,
        draft: draftOf(local?.id ?? (await bed.service.defaultCalendarId())),
        attachments: { add: [file.id], remove: [] },
      }),
    ).rejects.toThrow('Only Outlook events');

    await sync.syncNow();
    const calendar: CalendarSummary = await accountCalendar();
    await bed.files.release([file.id]);
    await expect(
      bed.service.saveEvent({
        scope: EditScope.Series,
        draft: draftOf(calendar.id),
        attachments: { add: [file.id], remove: [] },
      }),
    ).rejects.toThrow('no longer there');
  });

  it('tidies away kept files no waiting change names any more', async (): Promise<void> => {
    await sync.syncNow();
    const calendar: CalendarSummary = await accountCalendar();
    const kept: StagedEventFile = await dropped('Kept.txt', new TextEncoder().encode('kept'));
    const orphan: StagedEventFile = await dropped('Orphan.txt', new TextEncoder().encode('orphan'));
    server.isOffline = true;
    await bed.service.saveEvent({
      scope: EditScope.Series,
      draft: draftOf(calendar.id),
      attachments: { add: [kept.id, orphan.id], remove: [] },
    });
    // As if the event were deleted before its files went: the change naming the orphan is gone.
    const entries: ReadonlyArray<OutboxEntry> = (await bed.outbox.all()).filter(
      (entry: OutboxEntry): boolean => entry.payload.file?.id === orphan.id,
    );
    for (const entry of entries) {
      await bed.outbox.remove(entry.id);
    }

    await sync.sweepFiles();

    await expect(bed.files.read(kept.id, 0, 4)).resolves.toEqual(new TextEncoder().encode('kept'));
    await expect(bed.files.read(orphan.id, 0, 4)).rejects.toThrow('no longer there');
  });
});

describe('EventFileStaging', (): void => {
  let bed: CalendarTestBed;

  beforeEach(async (): Promise<void> => {
    bed = await new CalendarTestBed().start();
  });

  it('refuses a dropped file larger than it said, and one too large to send', async (): Promise<void> => {
    const file: StagedEventFile = await bed.files.begin({ name: 'a.txt', contentType: '', size: 3 });
    await expect(bed.files.append(file.id, new Uint8Array(4))).rejects.toThrow('not waiting');
    await expect(bed.files.begin({ name: 'big.bin', contentType: '', size: 26 * 1024 * 1024 })).rejects.toThrow(
      'larger than Orbit sends',
    );
    expect(() => bed.files.claim([file.id])).toThrow('no longer there');
  });

  it('keeps a dropped file under a safe name and a type it can be sent with', async (): Promise<void> => {
    const file: StagedEventFile = await bed.files.begin({
      name: '../../.ssh/id_rsa',
      contentType: 'text/html; charset=utf-8\r\nX-Evil: 1',
      size: 2,
    });
    expect(file.name).not.toContain('/');
    expect(file.contentType).toBe('application/octet-stream');
  });

  it('lets go of a file the user removed', async (): Promise<void> => {
    const file: StagedEventFile = await bed.files.begin({ name: 'a.txt', contentType: '', size: 1 });
    await bed.files.append(file.id, new Uint8Array([65]));
    await bed.files.release([file.id]);
    await expect(bed.files.read(file.id, 0, 1)).rejects.toThrow('no longer there');
  });

  it('refuses a chosen folder or empty file', async (): Promise<void> => {
    const folder: string = await mkdtemp(join(tmpdir(), 'orbit-chosen-'));
    await writeFile(join(folder, 'empty.txt'), '');
    expect(await bed.files.addCopy(folder)).toBeUndefined();
    expect(await bed.files.addCopy(join(folder, 'empty.txt'))).toBeUndefined();
    expect(await readdir(folder)).toEqual(['empty.txt']);
  });
});
