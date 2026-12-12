import { basename, extname, join } from 'node:path';

import type { AttachmentData } from '@shared/notes/attachment-data';
import type { AttachmentId } from '@shared/notes/attachment-id';
import type { ExportResult } from '@shared/notes/export-result';
import { isAttachmentId } from '@shared/notes/is-attachment-id';
import type { NoteMarkdown } from '@shared/notes/markdown/note-markdown';
import type { Note } from '@shared/notes/note';
import { NoteExportFormat } from '@shared/notes/note-export-format';
import type { Notebook } from '@shared/notes/notebook';
import type { NotebookId } from '@shared/notes/notebook-id';

import type { AttachmentStore } from '../attachments/attachment-store';
import type { NoteFiles } from '../files/note-files';
import { NotesError } from '../notes-error';
import type { NotePrinter } from '../printing/note-printer';
import type { NoteStore } from '../storage/note-store';
import type { NotebookStore } from '../storage/notebook-store';
import { noteFrontMatter } from './note-front-matter';
import type { NotesFolderPlan } from './notes-folder-plan';
import { NotesFolderPlanner } from './notes-folder-planner';
import { noteHtmlDocument } from './note-html-document';
import type { NotePage } from './note-page';
import { safeFileName } from './safe-file-name';

const attachmentReference: RegExp = /\(attachment:([0-9a-f]{64}\.[a-z0-9]{1,10})\)/g;

/**
 * Writes notes out as ordinary files, so nothing the user writes in Orbit is ever locked in:
 * a notebook (or everything) as a folder of Markdown files with front matter, notebooks and
 * sections as folders and images in an `attachments` folder; a single note as Markdown (with its
 * images beside it), as one self-contained HTML page, or as a PDF of that page. Never overwrites:
 * a name already taken gets a number.
 */
export class NoteExporter {
  private readonly planner: NotesFolderPlanner = new NotesFolderPlanner();

  public constructor(
    private readonly files: NoteFiles,
    private readonly notes: NoteStore,
    private readonly notebooks: NotebookStore,
    private readonly attachments: AttachmentStore,
    private readonly markdown: NoteMarkdown,
    private readonly printer: NotePrinter,
  ) {}

  /**
   * @param folder The folder chosen; the export goes in a new folder inside it.
   * @param notebookId The notebook, or `undefined` for every note.
   */
  public async exportNotes(folder: string, notebookId: NotebookId | undefined): Promise<ExportResult> {
    const all: ReadonlyArray<Notebook> = await this.notebooks.list();
    const top: Notebook | undefined =
      notebookId === undefined ? undefined : all.find((notebook: Notebook): boolean => notebook.id === notebookId);
    if (notebookId !== undefined && top === undefined) {
      throw new NotesError('There is no such notebook.');
    }
    const root: string = await this.unusedPath(folder, safeFileName(top?.name ?? 'Orbit Notes'), '');
    const plan: NotesFolderPlan = this.planner.plan(await this.notes.forExport(notebookId), all, notebookId);
    for (const file of plan.files) {
      await this.files.write(join(root, ...file.path), file.content);
    }
    const written: number = await this.copyImages(plan.images, join(root, 'attachments'));
    return { path: root, notes: plan.files.length, attachments: written };
  }

  /**
   * @param note The note.
   * @param file The file chosen.
   * @param format Markdown, with images in a folder beside it; one HTML page with them inside; or
   * a PDF laid out from that page.
   */
  public async exportNote(note: Note, file: string, format: NoteExportFormat): Promise<ExportResult> {
    if (format === NoteExportFormat.Html) {
      const page: NotePage = await this.pageOf(note);
      await this.files.write(file, page.html);
      return { path: file, notes: 1, attachments: page.images };
    }
    if (format === NoteExportFormat.Pdf) {
      const page: NotePage = await this.pageOf(note);
      await this.files.write(file, await this.printer.toPdf(page.html));
      return { path: file, notes: 1, attachments: page.images };
    }
    const images: Set<AttachmentId> = new Set<AttachmentId>();
    const folderName: string = `${basename(file, extname(file))} files`;
    const body: string = this.planner.relink(note.body, encodeURI(folderName), images);
    await this.files.write(file, `${noteFrontMatter(note)}${body}`);
    const written: number = await this.copyImages(images, join(file, '..', folderName));
    return { path: file, notes: 1, attachments: written };
  }

  /**
   * Prints a note through the system's print dialog, laid out as its exported page is.
   * @param note The note.
   */
  public async printNote(note: Note): Promise<void> {
    await this.printer.print((await this.pageOf(note)).html);
  }

  /** The note as one standalone HTML page, its images inside it. */
  private async pageOf(note: Note): Promise<NotePage> {
    const data: Map<AttachmentId, string> = new Map<AttachmentId, string>();
    for (const match of note.body.matchAll(attachmentReference)) {
      const id: string | undefined = match[1];
      if (isAttachmentId(id) && !data.has(id)) {
        const image: AttachmentData | undefined = await this.attachments.read(id);
        if (image !== undefined) {
          data.set(id, image.dataUrl);
        }
      }
    }
    const html: string = this.markdown.toHtml(note.body, {
      allowHtml: false,
      resolveAttachment: (id: AttachmentId): string | undefined => data.get(id),
    });
    return { html: noteHtmlDocument(note.title, html), images: data.size };
  }

  private async copyImages(images: ReadonlySet<AttachmentId>, folder: string): Promise<number> {
    let written: number = 0;
    for (const id of images) {
      const bytes: Uint8Array | undefined = await this.attachments.bytesOf(id);
      if (bytes !== undefined) {
        await this.files.write(join(folder, id), bytes);
        written++;
      }
    }
    return written;
  }

  private async unusedPath(folder: string, name: string, extension: string): Promise<string> {
    let candidate: string = join(folder, `${name}${extension}`);
    for (let count: number = 2; (await this.files.stat(candidate)) !== undefined; count++) {
      candidate = join(folder, `${name} (${String(count)})${extension}`);
    }
    return candidate;
  }
}
