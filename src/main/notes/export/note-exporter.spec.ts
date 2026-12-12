import { join } from 'node:path';

import type { Attachment } from '@shared/notes/attachment';
import type { ExportResult } from '@shared/notes/export-result';
import { ImportSource } from '@shared/notes/import-source';
import { NoteMarkdown } from '@shared/notes/markdown/note-markdown';
import type { Note } from '@shared/notes/note';
import { NoteExportFormat } from '@shared/notes/note-export-format';
import type { Notebook } from '@shared/notes/notebook';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { NoteImporter } from '../import/note-importer';
import { FakeNotePrinter } from '../testing/fake-note-printer';
import { NotesTestBed } from '../testing/notes-test-bed';
import { NoteExporter } from './note-exporter';

const pixel: string =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

describe('NoteExporter', (): void => {
  let bed: NotesTestBed;
  let exporter: NoteExporter;
  let printer: FakeNotePrinter;

  beforeEach(async (): Promise<void> => {
    bed = await NotesTestBed.create();
    printer = new FakeNotePrinter();
    exporter = new NoteExporter(bed.files, bed.notes, bed.notebooks, bed.attachments, new NoteMarkdown(), printer);
  });

  afterEach(async (): Promise<void> => {
    await bed.dispose();
  });

  it('exports a notebook as folders of Markdown with front matter and images', async (): Promise<void> => {
    const work: Notebook = await bed.service.createNotebook({ name: 'Work' });
    const meetings: Notebook = await bed.service.createNotebook({ name: 'Meetings', parentId: work.id });
    const image: Attachment = await bed.service.addAttachment({ fileName: 'dot.png', dataUrl: pixel });
    await bed.service.createNote({ notebookId: work.id, title: 'Plan', body: 'Text', tags: ['q4'] });
    await bed.service.createNote({ notebookId: work.id, title: 'Plan', body: 'Again' });
    await bed.service.createNote({ notebookId: meetings.id, body: `# Standup\n![dot](attachment:${image.id})` });
    await bed.service.createNote({ title: 'Elsewhere' });
    const out: string = join(bed.folder, 'out');

    const result: ExportResult = await exporter.exportNotes(out, work.id);

    expect(result).toEqual({ path: join(out, 'Work'), notes: 3, attachments: 1 });
    await expect(bed.files.readText(join(out, 'Work', 'Plan.md'))).resolves.toContain('tags: ["q4"]');
    await expect(bed.files.readText(join(out, 'Work', 'Plan (2).md'))).resolves.toContain('Again');
    await expect(bed.files.readText(join(out, 'Work', 'Meetings', 'Standup.md'))).resolves.toContain(
      `![dot](../attachments/${image.id})`,
    );
    await expect(bed.files.stat(join(out, 'Work', 'attachments', image.id))).resolves.toBeDefined();
    const again: ExportResult = await exporter.exportNotes(out, work.id);
    expect(again.path).toBe(join(out, 'Work (2)'));
  });

  it('exports a note as one HTML page with its images inside', async (): Promise<void> => {
    const image: Attachment = await bed.service.addAttachment({ fileName: 'dot.png', dataUrl: pixel });
    const note: Note = await bed.service.createNote({
      body: `# Hi <script>x()</script>\n\n![dot](attachment:${image.id})`,
    });
    const file: string = join(bed.folder, 'Hi.html');
    await exporter.exportNote(note, file, NoteExportFormat.Html);
    const html: string = await bed.files.readText(file);
    expect(html).toContain(`src="${pixel}"`);
    expect(html).not.toContain('<script>');
    expect(html).toContain("default-src 'none'");
  });

  it('exports a note as a PDF laid out from its page, images inside', async (): Promise<void> => {
    const image: Attachment = await bed.service.addAttachment({ fileName: 'dot.png', dataUrl: pixel });
    const note: Note = await bed.service.createNote({ body: `# Trip\n\n![dot](attachment:${image.id})` });
    const file: string = join(bed.folder, 'Trip.pdf');

    const result: ExportResult = await exporter.exportNote(note, file, NoteExportFormat.Pdf);

    expect(result).toEqual({ path: file, notes: 1, attachments: 1 });
    expect(printer.laidOut).toHaveLength(1);
    expect(printer.laidOut[0]).toContain(`src="${pixel}"`);
    expect(printer.laidOut[0]).toContain('@media print');
    await expect(bed.files.readText(file)).resolves.toMatch(/^%PDF-fake/);
  });

  it('prints a note from the same page', async (): Promise<void> => {
    const note: Note = await bed.service.createNote({ body: '# Shopping\n\n- Bread' });

    await exporter.printNote(note);

    expect(printer.printed).toHaveLength(1);
    expect(printer.printed[0]).toContain('<title>Shopping</title>');
    expect(printer.printed[0]).toContain('<li>Bread</li>');
  });

  it('exports a note as Markdown with its images beside it', async (): Promise<void> => {
    const image: Attachment = await bed.service.addAttachment({ fileName: 'dot.png', dataUrl: pixel });
    const note: Note = await bed.service.createNote({ body: `![dot](attachment:${image.id})` });
    const file: string = join(bed.folder, 'My note.md');
    await exporter.exportNote(note, file, NoteExportFormat.Markdown);
    await expect(bed.files.readText(file)).resolves.toContain(`![dot](My%20note%20files/${image.id})`);
    await expect(bed.files.stat(join(bed.folder, 'My note files', image.id))).resolves.toBeDefined();
  });

  it('exports an attached PDF beside the note, and with the notebook', async (): Promise<void> => {
    const pdf: Attachment = await bed.attachments.addBytes('Plan.pdf', Buffer.from('%PDF-1.4\n'));
    const note: Note = await bed.service.createNote({ title: 'Plan', body: `[Plan.pdf](attachment:${pdf.id})` });
    const file: string = join(bed.folder, 'Plan.md');

    const result: ExportResult = await exporter.exportNote(note, file, NoteExportFormat.Markdown);

    expect(result.attachments).toBe(1);
    await expect(bed.files.readText(file)).resolves.toContain(`[Plan.pdf](Plan%20files/${pdf.id})`);
    await expect(bed.files.readText(join(bed.folder, 'Plan files', pdf.id))).resolves.toBe('%PDF-1.4\n');
    const all: ExportResult = await exporter.exportNotes(join(bed.folder, 'out'), undefined);
    await expect(bed.files.stat(join(all.path, 'attachments', pdf.id))).resolves.toBeDefined();
  });

  it('round-trips through import', async (): Promise<void> => {
    const notebook: Notebook = await bed.service.createNotebook({ name: 'Trip' });
    await bed.service.createNote({ notebookId: notebook.id, title: 'Packing', body: 'Socks', tags: ['travel'] });
    const result: ExportResult = await exporter.exportNotes(join(bed.folder, 'out'), notebook.id);
    await new NoteImporter(bed.files, bed.notes, bed.notebooks, bed.attachments, bed.clock).importFolder(
      result.path,
      ImportSource.Folder,
    );
    await expect(bed.service.findNote('Packing')).resolves.toMatchObject({ tags: ['travel'] });
    expect((await bed.service.listNotebooks()).map((each: Notebook): string => each.name)).toEqual(['Trip', 'Trip']);
  });
});
