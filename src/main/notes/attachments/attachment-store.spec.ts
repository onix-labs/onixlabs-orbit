import type { Attachment } from '@shared/notes/attachment';
import type { AttachmentData } from '@shared/notes/attachment-data';
import { NoteState } from '@shared/notes/note-state';
import type { Note } from '@shared/notes/note';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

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

  it('lets an image go once no note refers to it', async (): Promise<void> => {
    const image: Attachment = await bed.attachments.addDataUrl('one.png', pixel);
    const note: Note = await bed.service.createNote({ body: `![](attachment:${image.id})` });
    await expect(bed.attachments.removeUnused()).resolves.toBe(0);
    await bed.service.setNoteState(note.id, NoteState.Trashed);
    await bed.service.emptyTrash();
    await expect(bed.attachments.read(image.id)).resolves.toBeUndefined();
  });
});
