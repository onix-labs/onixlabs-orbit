import { readFile } from 'node:fs/promises';
import { basename } from 'node:path';

import type { Attachment } from '@shared/notes/attachment';
import { isAttachmentId } from '@shared/notes/is-attachment-id';
import { NoteAttachmentRisk } from '@shared/notes/note-attachment-risk';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { FileQuarantine } from '../../security/file-quarantine';
import { RecordingAttachmentViewer } from '../../testing/recording-attachment-viewer';
import { RecordingFileOpener } from '../../testing/recording-file-opener';
import { NotesTestBed } from '../testing/notes-test-bed';
import { AttachmentOpener } from './attachment-opener';

class RecordingQuarantine extends FileQuarantine {
  public readonly marked: Array<string> = [];

  public async mark(path: string): Promise<void> {
    this.marked.push(path);
    return Promise.resolve();
  }
}

describe('AttachmentOpener', (): void => {
  let bed: NotesTestBed;
  let viewer: RecordingAttachmentViewer;
  let files: RecordingFileOpener;
  let quarantine: RecordingQuarantine;
  let opener: AttachmentOpener;

  beforeEach(async (): Promise<void> => {
    bed = await NotesTestBed.create();
    viewer = new RecordingAttachmentViewer();
    files = new RecordingFileOpener();
    quarantine = new RecordingQuarantine();
    opener = new AttachmentOpener(bed.attachments, bed.files, viewer, files, quarantine);
  });

  afterEach(async (): Promise<void> => {
    await bed.dispose();
  });

  it('opens a copy under its own name, marked as from the internet', async (): Promise<void> => {
    const kept: Attachment = await bed.attachments.addBytes('Minutes.txt', Buffer.from('Agreed.'));
    await expect(opener.open(kept.id, false)).resolves.toEqual({ isOpened: true });
    const path: string = files.opened[0] ?? '';
    expect(basename(path)).toBe('Minutes.txt');
    expect(quarantine.marked).toEqual(files.opened);
    expect(await readFile(path, 'utf8')).toBe('Agreed.');
  });

  it('asks first before opening a program, as a download would', async (): Promise<void> => {
    const kept: Attachment = await bed.attachments.addBytes('setup.exe', Buffer.from('MZ…'));
    await expect(opener.open(kept.id, false)).resolves.toEqual({
      isOpened: false,
      risk: NoteAttachmentRisk.Dangerous,
    });
    expect(files.opened).toEqual([]);
    await expect(opener.open(kept.id, true)).resolves.toEqual({ isOpened: true, risk: NoteAttachmentRisk.Dangerous });
    expect(files.opened).toHaveLength(1);
  });

  it('asks first when the content is not what the name says', async (): Promise<void> => {
    const kept: Attachment = await bed.attachments.addBytes('invoice.pdf', Buffer.from('#!/bin/sh'));
    await expect(opener.open(kept.id, false)).resolves.toMatchObject({ isOpened: false });
    const named: Attachment = await bed.attachments.addBytes('invoice2.pdf', Buffer.from('<html>'));
    await expect(opener.open(named.id, false)).resolves.toEqual({
      isOpened: false,
      risk: NoteAttachmentRisk.Mismatch,
    });
  });

  it('previews only what really is a PDF, in the PDF window', async (): Promise<void> => {
    const pdf: Attachment = await bed.attachments.addBytes('Plan.pdf', Buffer.from('%PDF-1.4\n'));
    const fake: Attachment = await bed.attachments.addBytes('Fake.pdf', Buffer.from('<html>'));
    await expect(opener.preview(pdf.id)).resolves.toBe(true);
    await expect(opener.preview(fake.id)).resolves.toBe(false);
    expect(viewer.pdfs.map((path: string): string => basename(path))).toEqual(['Plan.pdf']);
    expect(quarantine.marked).toEqual(viewer.pdfs);
  });

  it('says so for an attachment that is not kept', async (): Promise<void> => {
    const missing: string = `${'a'.repeat(64)}.pdf`;
    expect(isAttachmentId(missing)).toBe(true);
    if (isAttachmentId(missing)) {
      await expect(opener.open(missing, false)).rejects.toThrow('no longer kept');
    }
  });
});
