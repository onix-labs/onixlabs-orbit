import { join } from 'node:path';
import { deflateRawSync } from 'node:zlib';

import { IpcChannel } from '@shared/ipc/ipc-channel';
import { ImportSource } from '@shared/notes/import-source';
import { NoteMarkdown } from '@shared/notes/markdown/note-markdown';
import type { Note } from '@shared/notes/note';
import { NoteExportFormat } from '@shared/notes/note-export-format';
import { NoteState } from '@shared/notes/note-state';
import type { Notebook } from '@shared/notes/notebook';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { EventPublisher } from '../ipc/event-publisher';
import { OrbitEvents } from '../events/orbit-events';
import { NoteExporter } from './export/note-exporter';
import { AppleNotesImporter } from './import/apple/apple-notes-importer';
import { EvernoteImporter } from './import/evernote/evernote-importer';
import { NoteImporter } from './import/note-importer';
import { ZipArchive } from './import/zip-archive';
import { NotesNotifier } from './notes-notifier';
import { NotesTransfer } from './notes-transfer';
import { FakeNotePrinter } from './testing/fake-note-printer';
import { FakeNotesScriptRunner } from './testing/fake-notes-script-runner';
import { FakeNotesDialogs } from './testing/fake-notes-dialogs';
import { NotesTestBed } from './testing/notes-test-bed';

/** A minimal .zip of deflated entries. */
function zipOf(entries: ReadonlyArray<readonly [string, string | Uint8Array]>): Uint8Array {
  const parts: Array<Buffer> = [];
  const central: Array<Buffer> = [];
  let offset: number = 0;
  for (const [entryName, content] of entries) {
    const name: Buffer = Buffer.from(entryName);
    const raw: Buffer = typeof content === 'string' ? Buffer.from(content) : Buffer.from(content);
    const data: Buffer = deflateRawSync(raw);
    const local: Buffer = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(8, 8);
    local.writeUInt32LE(data.length, 18);
    local.writeUInt32LE(raw.length, 22);
    local.writeUInt16LE(name.length, 26);
    const header: Buffer = Buffer.alloc(46);
    header.writeUInt32LE(0x02014b50, 0);
    header.writeUInt16LE(8, 10);
    header.writeUInt32LE(data.length, 20);
    header.writeUInt32LE(raw.length, 24);
    header.writeUInt16LE(name.length, 28);
    header.writeUInt32LE(offset, 42);
    parts.push(local, name, data);
    central.push(header, name);
    offset += 30 + name.length + data.length;
  }
  const directory: Buffer = Buffer.concat(central);
  const end: Buffer = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(directory.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...parts, directory, end]);
}

describe('NotesTransfer', (): void => {
  let bed: NotesTestBed;
  let dialogs: FakeNotesDialogs;
  let transfer: NotesTransfer;
  let printer: FakeNotePrinter;

  beforeEach(async (): Promise<void> => {
    bed = await NotesTestBed.create();
    printer = new FakeNotePrinter();
    dialogs = new FakeNotesDialogs();
    transfer = new NotesTransfer(
      dialogs,
      bed.files,
      new NoteImporter(bed.files, bed.notes, bed.notebooks, bed.attachments, bed.clock),
      new EvernoteImporter(bed.files, bed.notes, bed.notebooks, bed.attachments, bed.clock),
      new AppleNotesImporter(
        'linux',
        new FakeNotesScriptRunner(),
        bed.notes,
        bed.notebooks,
        bed.attachments,
        bed.clock,
      ),
      new NoteExporter(bed.files, bed.notes, bed.notebooks, bed.attachments, new NoteMarkdown(), printer),
      new ZipArchive(bed.files),
      bed.service,
      new NotesNotifier(new EventPublisher(bed.broadcaster), new OrbitEvents((): void => undefined)),
      join(bed.folder, 'scratch'),
    );
  });

  afterEach(async (): Promise<void> => {
    await bed.dispose();
  });

  it('does nothing when the user cancels', async (): Promise<void> => {
    await expect(transfer.importNotes(ImportSource.Folder, 1)).resolves.toBeUndefined();
    await expect(transfer.exportNotes(undefined, 1)).resolves.toBeUndefined();
  });

  it('imports a Notion .zip, including the Part archives inside it, and cleans up', async (): Promise<void> => {
    const id: string = '0123456789abcdef0123456789abcdef';
    const part: Uint8Array = zipOf([[`Workspace/Ideas ${id}.md`, '# Ideas\n\nA lamp']]);
    const archive: string = join(bed.folder, 'Export.zip');
    await bed.files.write(archive, zipOf([['Export-Part-1.zip', part]]));
    dialogs.answer = archive;

    await expect(transfer.importNotes(ImportSource.Notion, 1)).resolves.toMatchObject({ notes: 1 });

    const notebooks: ReadonlyArray<string> = (await bed.service.listNotebooks()).map(
      (each: Notebook): string => each.name,
    );
    expect(notebooks).toEqual(['Notion']);
    await expect(bed.service.findNote('Ideas')).resolves.toBeDefined();
    await expect(bed.files.list(join(bed.folder, 'scratch'))).resolves.toEqual([]);
    expect(bed.broadcaster.sent).toContainEqual([IpcChannel.NotesChanged, { noteId: undefined }]);
  });

  it('exports a note to the file chosen and reveals it', async (): Promise<void> => {
    const note: Note = await bed.service.createNote({ title: 'Plan: v2', body: 'Text' });
    dialogs.answer = bed.folder;
    await expect(transfer.exportNote(note.id, NoteExportFormat.Markdown, 1)).resolves.toMatchObject({ notes: 1 });
    expect(dialogs.revealed).toEqual([`${bed.folder}/Plan- v2`]);
  });

  it('saves a note as a PDF in the file chosen and reveals it', async (): Promise<void> => {
    const note: Note = await bed.service.createNote({ title: 'Plan', body: 'Text' });
    dialogs.answer = bed.folder;
    await expect(transfer.exportNote(note.id, NoteExportFormat.Pdf, 1)).resolves.toMatchObject({ notes: 1 });
    expect(dialogs.revealed).toEqual([`${bed.folder}/Plan`]);
    expect(printer.laidOut).toHaveLength(1);
  });

  it('prints a note, and refuses one that does not exist', async (): Promise<void> => {
    const note: Note = await bed.service.createNote({ title: 'Plan', body: 'Text' });
    await transfer.printNote(note.id);
    expect(printer.printed).toHaveLength(1);
    await bed.service.setNoteState(note.id, NoteState.Trashed);
    await bed.service.deleteNote(note.id);
    await expect(transfer.printNote(note.id)).rejects.toThrow('There is no such note.');
  });
});
