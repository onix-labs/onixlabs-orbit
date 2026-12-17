import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import type { Attachment } from '@shared/notes/attachment';
import type { AttachmentData } from '@shared/notes/attachment-data';
import { noteLimits } from '@shared/notes/note-limits';
import { NoteState } from '@shared/notes/note-state';
import type { Note } from '@shared/notes/note';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { TemplateStore } from '../storage/template-store';
import { NotesTestBed } from '../testing/notes-test-bed';

const pixel: string =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

describe('AttachmentStore', (): void => {
  let bed: NotesTestBed;

  beforeEach(async (): Promise<void> => {
    bed = await NotesTestBed.create();
  });

  afterEach(async (): Promise<void> => {
    await bed.dispose();
  });

  it('stores an image once by its content and reads it back as a data address', async (): Promise<void> => {
    const first: Attachment = await bed.attachments.addDataUrl('one.png', pixel);
    const second: Attachment = await bed.attachments.addDataUrl('two.png', pixel);
    expect(second.id).toBe(first.id);
    expect(first).toMatchObject({ fileName: 'one.png', mediaType: 'image/png', size: 70 });
    const data: AttachmentData | undefined = await bed.attachments.read(first.id);
    expect(data?.dataUrl).toBe(pixel);
  });

  it('refuses anything but an image', async (): Promise<void> => {
    await expect(bed.attachments.addDataUrl('x.html', 'data:text/html;base64,PGI+')).rejects.toThrow('Only images');
  });

  it('keeps a PDF, or any other file, by its bytes, and never as a data address', async (): Promise<void> => {
    const pdf: Attachment = await bed.attachments.addBytes('Report.PDF', Buffer.from('%PDF-1.7\n%…'));
    expect(pdf).toMatchObject({ fileName: 'Report.PDF', mediaType: 'application/pdf' });
    expect(pdf.id).toMatch(/^[0-9a-f]{64}\.pdf$/);
    const fake: Attachment = await bed.attachments.addBytes('invoice.pdf', Buffer.from('<script>x</script>'));
    expect(fake.mediaType).toBe('application/octet-stream');
    const odd: Attachment = await bed.attachments.addBytes('notes.tar.gz?<b>', Buffer.from('x'));
    expect(odd.id).toMatch(/\.bin$/);
    await expect(bed.attachments.read(pdf.id)).resolves.toBeUndefined();
    const bytes: Uint8Array | undefined = await bed.attachments.bytesOf(pdf.id);
    expect(Buffer.from(bytes ?? []).toString()).toBe('%PDF-1.7\n%…');
  });

  it('keeps a picture as one by its bytes when its name says nothing', async (): Promise<void> => {
    const bytes: Buffer = Buffer.from(pixel.slice(pixel.indexOf(',') + 1), 'base64');
    const image: Attachment = await bed.attachments.addBytes('clipboard', bytes);
    expect(image).toMatchObject({ mediaType: 'image/png' });
    expect((await bed.attachments.read(image.id))?.dataUrl).toBe(pixel);
  });

  it('refuses a file that is empty or larger than the limit', async (): Promise<void> => {
    await expect(bed.attachments.addBytes('empty.txt', new Uint8Array())).rejects.toThrow('too large');
    const tooLarge: Uint8Array = new Uint8Array(noteLimits.attachmentBytes + 1);
    await expect(bed.attachments.addBytes('big.zip', tooLarge)).rejects.toThrow('too large');
    const path: string = join(bed.folder, 'big.zip');
    await writeFile(path, tooLarge);
    await expect(bed.attachments.attachFile(path)).rejects.toThrow('too large');
    await expect(bed.attachments.attachFile(bed.folder)).rejects.toThrow('a folder');
  });

  it('attaches a chosen file under its own name', async (): Promise<void> => {
    const path: string = join(bed.folder, 'Minutes.docx');
    await writeFile(path, 'PK…');
    await expect(bed.attachments.attachFile(path)).resolves.toMatchObject({ fileName: 'Minutes.docx', size: 5 });
  });

  it('says how many files are kept and the room they take', async (): Promise<void> => {
    await expect(bed.attachments.usage()).resolves.toEqual({ files: 0, bytes: 0 });
    await bed.attachments.addDataUrl('one.png', pixel);
    await bed.attachments.addBytes('a.txt', Buffer.from('hello'));
    await bed.attachments.addBytes('again.txt', Buffer.from('hello'));
    await expect(bed.attachments.usage()).resolves.toEqual({ files: 2, bytes: 75 });
  });

  it('lets an image go once no note refers to it', async (): Promise<void> => {
    const image: Attachment = await bed.attachments.addDataUrl('one.png', pixel);
    const note: Note = await bed.service.createNote({ body: `![](attachment:${image.id})` });
    await expect(bed.attachments.removeUnused()).resolves.toBe(0);
    await bed.service.setNoteState(note.id, NoteState.Trashed);
    bed.clock.advance(10 * 60 * 1000);
    await bed.service.emptyTrash();
    await expect(bed.attachments.read(image.id)).resolves.toBeUndefined();
  });

  it('spares a file kept in the last few minutes, whose note may not be saved yet', async (): Promise<void> => {
    const file: Attachment = await bed.attachments.addBytes('draft.txt', Buffer.from('draft'));

    await expect(bed.attachments.removeUnused()).resolves.toBe(0);
    bed.clock.advance(10 * 60 * 1000);

    await expect(bed.attachments.removeUnused()).resolves.toBe(1);
    await expect(bed.attachments.bytesOf(file.id)).resolves.toBeUndefined();
  });

  it('keeps a file a to-do or a template still uses', async (): Promise<void> => {
    const forTodo: Attachment = await bed.attachments.addBytes('plan.txt', Buffer.from('plan'));
    const forTemplate: Attachment = await bed.attachments.addBytes('logo.txt', Buffer.from('logo'));
    await bed.database.transaction([
      {
        sql: `INSERT INTO todo_attachments (todo_id, attachment_id, file_name, media_type, size, added_at)
          VALUES ('todo-1', ?, 'plan.txt', 'application/octet-stream', 4, '2026-11-20T09:00:00.000Z')`,
        parameters: [forTodo.id],
      },
    ]);
    await new TemplateStore(bed.database, bed.rows).save(
      'Weekly',
      'Weekly',
      `[logo](attachment:${forTemplate.id})`,
      [],
      bed.clock.now().toISOString(),
    );
    bed.clock.advance(10 * 60 * 1000);

    await bed.attachments.removeUnused();

    await expect(bed.attachments.bytesOf(forTodo.id)).resolves.toBeDefined();
    await expect(bed.attachments.bytesOf(forTemplate.id)).resolves.toBeDefined();
  });
});
