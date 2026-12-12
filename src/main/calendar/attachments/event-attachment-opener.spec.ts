import { readFile, writeFile } from 'node:fs/promises';
import { basename } from 'node:path';

import type { CalendarEventId } from '@shared/calendar/models/calendar-event-id';
import type { EventAttachment } from '@shared/calendar/models/event-attachment';
import { EventAttachmentRisk } from '@shared/calendar/models/event-attachment-risk';
import { isCalendarEventId } from '@shared/calendar/models/is-calendar-event-id';
import { calendarOpenAttachmentContract } from '@shared/ipc/contracts/calendar-open-attachment-contract';
import { beforeEach, describe, expect, it } from 'vitest';

import { FileQuarantine } from '../../security/file-quarantine';
import { RecordingAttachmentViewer } from '../../testing/recording-attachment-viewer';
import { RecordingFileOpener } from '../../testing/recording-file-opener';
import type { AttachmentSource } from './attachment-source';
import { EventAttachmentOpener, largestAttachment } from './event-attachment-opener';

class RecordingQuarantine extends FileQuarantine {
  public readonly marked: Array<string> = [];

  public async mark(path: string): Promise<void> {
    this.marked.push(path);
    return Promise.resolve();
  }
}

class MemorySource implements AttachmentSource {
  public readonly files: Map<string, readonly [EventAttachment, Uint8Array | undefined]> = new Map<
    string,
    readonly [EventAttachment, Uint8Array | undefined]
  >();
  public fetched: number = 0;

  public add(
    name: string,
    contentType: string,
    bytes: Uint8Array | undefined,
    extra: Partial<EventAttachment> = {},
  ): string {
    const id: string = `a${String(this.files.size + 1)}`;
    this.files.set(id, [{ id, name, contentType, size: bytes?.byteLength ?? 0, ...extra }, bytes]);
    return id;
  }

  public async listAttachments(_eventId: CalendarEventId): Promise<ReadonlyArray<EventAttachment>> {
    return Promise.resolve(
      [...this.files.values()].map(
        ([attachment]: readonly [EventAttachment, Uint8Array | undefined]): EventAttachment => attachment,
      ),
    );
  }

  public async fetchAttachment(_eventId: CalendarEventId, attachmentId: string): Promise<Uint8Array | undefined> {
    this.fetched += 1;
    return Promise.resolve(this.files.get(attachmentId)?.[1]);
  }
}

const pdf: Uint8Array = new TextEncoder().encode('%PDF-1.7\n%…');
const program: Uint8Array = Uint8Array.from([0x4d, 0x5a, 0x90, 0x00, 0x03]);

function eventId(): CalendarEventId {
  const id: string = 'event-1';
  if (!isCalendarEventId(id)) {
    throw new Error('Not an event id.');
  }
  return id;
}

describe('EventAttachmentOpener', (): void => {
  let source: MemorySource;
  let viewer: RecordingAttachmentViewer;
  let files: RecordingFileOpener;
  let quarantine: RecordingQuarantine;
  let opener: EventAttachmentOpener;

  beforeEach((): void => {
    source = new MemorySource();
    viewer = new RecordingAttachmentViewer();
    files = new RecordingFileOpener();
    quarantine = new RecordingQuarantine();
    opener = new EventAttachmentOpener(source, viewer, files, quarantine, writeFile);
  });

  it('shows a PDF in the sandboxed PDF window, from a copy marked as from the internet', async (): Promise<void> => {
    const id: string = source.add('Agenda.pdf', 'application/pdf', pdf);
    await expect(opener.open(eventId(), id, false)).resolves.toEqual({ isOpened: true });
    expect(files.opened).toEqual([]);
    expect(viewer.pdfs).toHaveLength(1);
    expect(basename(viewer.pdfs[0] ?? '')).toBe('Agenda.pdf');
    expect(quarantine.marked).toEqual(viewer.pdfs);
    expect(await readFile(viewer.pdfs[0] ?? '', 'utf8')).toContain('%PDF');
  });

  it('judges by content: a PDF named otherwise still shows as a PDF, never runs', async (): Promise<void> => {
    const id: string = source.add('notes.txt', 'text/plain', pdf);
    await opener.open(eventId(), id, false);
    expect(viewer.pdfs).toHaveLength(1);
    expect(files.opened).toEqual([]);
  });

  it('never opens a program, whatever it is called, even when the user asks again', async (): Promise<void> => {
    const disguised: string = source.add('Invoice.pdf', 'application/pdf', program);
    const named: string = source.add('setup.exe', 'application/octet-stream', new TextEncoder().encode('hello'));
    for (const id of [disguised, named]) {
      await expect(opener.open(eventId(), id, false)).resolves.toEqual({
        isOpened: false,
        risk: EventAttachmentRisk.Dangerous,
      });
      await expect(opener.open(eventId(), id, true)).resolves.toEqual({
        isOpened: false,
        risk: EventAttachmentRisk.Dangerous,
      });
    }
    expect(files.opened).toEqual([]);
    expect(viewer.pdfs).toEqual([]);
  });

  it('opens a file whose content isn’t what its name says only once the user agrees', async (): Promise<void> => {
    const id: string = source.add('photo.png', 'image/png', new TextEncoder().encode('not a picture'));
    await expect(opener.open(eventId(), id, false)).resolves.toEqual({
      isOpened: false,
      risk: EventAttachmentRisk.Mismatch,
    });
    expect(files.opened).toEqual([]);
    await expect(opener.open(eventId(), id, true)).resolves.toEqual({
      isOpened: true,
      risk: EventAttachmentRisk.Mismatch,
    });
    expect(files.opened).toHaveLength(1);
  });

  it('refuses a file over the cap before fetching it, and one that turns out larger', async (): Promise<void> => {
    const declared: string = source.add('Huge.zip', 'application/zip', undefined, { size: largestAttachment + 1 });
    await expect(opener.open(eventId(), declared, true)).resolves.toEqual({
      isOpened: false,
      risk: EventAttachmentRisk.TooLarge,
    });
    expect(source.fetched).toBe(0);
    const actual: string = source.add('Big.txt', 'text/plain', new Uint8Array(largestAttachment + 1), { size: 10 });
    await expect(opener.open(eventId(), actual, true)).resolves.toEqual({
      isOpened: false,
      risk: EventAttachmentRisk.TooLarge,
    });
  });

  it('gives a file a safe name of its own', async (): Promise<void> => {
    const id: string = source.add('../../.ssh/authorized_keys', 'text/plain', new TextEncoder().encode('x'));
    await opener.open(eventId(), id, false);
    expect(basename(files.opened[0] ?? '')).toBe('-..-.ssh-authorized_keys');
  });

  it('leaves links to the browser, and refuses one it can’t fetch', async (): Promise<void> => {
    const link: string = source.add('Plan', '', undefined, { url: 'https://drive.google.com/file/d/1' });
    await expect(opener.open(eventId(), link, false)).rejects.toThrow();
    const gone: string = source.add('Gone.txt', 'text/plain', undefined);
    await expect(opener.open(eventId(), gone, false)).rejects.toThrow();
  });

  it('lets a window name an attachment only by its event and id', (): void => {
    const contract: typeof calendarOpenAttachmentContract = calendarOpenAttachmentContract;
    expect(contract.request.safeParse({ eventId: 'event-1', attachmentId: 'a1', isConfirmed: false }).success).toBe(
      true,
    );
    expect(
      contract.request.safeParse({ eventId: 'event-1', attachmentId: 'a1', isConfirmed: false, path: '/etc' }).success,
    ).toBe(false);
    expect(contract.request.safeParse({ eventId: '../x', attachmentId: 'a1', isConfirmed: false }).success).toBe(false);
  });
});
