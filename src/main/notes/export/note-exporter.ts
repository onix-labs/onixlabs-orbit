import { basename, extname, join, posix } from 'node:path';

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
import type { NoteStore } from '../storage/note-store';
import type { NotebookStore } from '../storage/notebook-store';
import { noteFrontMatter } from './note-front-matter';
import { noteHtmlDocument } from './note-html-document';
import { safeFileName } from './safe-file-name';

const attachmentReference: RegExp = /\(attachment:([0-9a-f]{64}\.[a-z]+)\)/g;

/**
 * Writes notes out as ordinary files, so nothing the user writes in Orbit is ever locked in:
 * a notebook (or everything) as a folder of Markdown files with front matter, notebooks and
 * sections as folders and images in an `attachments` folder; a single note as Markdown (with its
 * images beside it) or as one self-contained HTML page. Never overwrites: a name already taken
 * gets a number.
 */
export class NoteExporter {
  public constructor(
    private readonly files: NoteFiles,
    private readonly notes: NoteStore,
    private readonly notebooks: NotebookStore,
    private readonly attachments: AttachmentStore,
    private readonly markdown: NoteMarkdown,
  ) {}

  /**
   * @param folder The folder chosen; the export goes in a new folder inside it.
   * @param notebookId The notebook, or `undefined` for every note.
   */
  public async exportNotes(folder: string, notebookId: NotebookId | undefined): Promise<ExportResult> {
    const all: ReadonlyArray<Notebook> = await this.notebooks.list();
    const byId: ReadonlyMap<NotebookId, Notebook> = new Map<NotebookId, Notebook>(
      all.map((notebook: Notebook): [NotebookId, Notebook] => [notebook.id, notebook]),
    );
    const top: Notebook | undefined = notebookId === undefined ? undefined : byId.get(notebookId);
    if (notebookId !== undefined && top === undefined) {
      throw new NotesError('There is no such notebook.');
    }
    const root: string = await this.unusedPath(folder, safeFileName(top?.name ?? 'Orbit Notes'), '');
    const notes: ReadonlyArray<Note> = await this.notes.forExport(notebookId);
    const used: Map<string, Set<string>> = new Map<string, Set<string>>();
    const images: Set<AttachmentId> = new Set<AttachmentId>();
    for (const note of notes) {
      const segments: ReadonlyArray<string> = this.segmentsOf(note.notebookId, byId, notebookId);
      const name: string = this.claim(used, segments.join('/'), safeFileName(note.title));
      const toAttachments: string =
        segments.length === 0 ? 'attachments' : `${'../'.repeat(segments.length)}attachments`;
      const body: string = this.relink(note.body, toAttachments, images);
      await this.files.write(join(root, ...segments, `${name}.md`), `${noteFrontMatter(note)}${body}`);
    }
    const written: number = await this.copyImages(images, join(root, 'attachments'));
    return { path: root, notes: notes.length, attachments: written };
  }

  /**
   * @param note The note.
   * @param file The file chosen.
   * @param format Markdown, with images in a folder beside it, or one HTML page with them inside.
   */
  public async exportNote(note: Note, file: string, format: NoteExportFormat): Promise<ExportResult> {
    const images: Set<AttachmentId> = new Set<AttachmentId>();
    if (format === NoteExportFormat.Html) {
      const data: Map<AttachmentId, string> = new Map<AttachmentId, string>();
      for (const match of note.body.matchAll(attachmentReference)) {
        const id: string | undefined = match[1];
        if (isAttachmentId(id) && !data.has(id)) {
          const image: { readonly dataUrl: string } | undefined = await this.attachments.read(id);
          if (image !== undefined) {
            data.set(id, image.dataUrl);
          }
        }
      }
      const html: string = this.markdown.toHtml(note.body, {
        allowHtml: false,
        resolveAttachment: (id: AttachmentId): string | undefined => data.get(id),
      });
      await this.files.write(file, noteHtmlDocument(note.title, html));
      return { path: file, notes: 1, attachments: data.size };
    }
    const folderName: string = `${basename(file, extname(file))} files`;
    const body: string = this.relink(note.body, encodeURI(folderName), images);
    await this.files.write(file, `${noteFrontMatter(note)}${body}`);
    const written: number = await this.copyImages(images, join(file, '..', folderName));
    return { path: file, notes: 1, attachments: written };
  }

  /** Points `attachment:` images at the exported copies, collecting the ids to copy. */
  private relink(body: string, folder: string, images: Set<AttachmentId>): string {
    return body.replace(attachmentReference, (whole: string, id: string): string => {
      if (!isAttachmentId(id)) {
        return whole;
      }
      images.add(id);
      return `(${posix.join(folder, id)})`;
    });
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

  /** The folders from the exported notebook down to a note's notebook. */
  private segmentsOf(
    notebookId: NotebookId | undefined,
    byId: ReadonlyMap<NotebookId, Notebook>,
    top: NotebookId | undefined,
  ): ReadonlyArray<string> {
    const names: Array<string> = [];
    const seen: Set<NotebookId> = new Set<NotebookId>();
    let current: Notebook | undefined = notebookId === undefined ? undefined : byId.get(notebookId);
    while (current !== undefined && current.id !== top && !seen.has(current.id)) {
      seen.add(current.id);
      names.unshift(safeFileName(current.name));
      current = current.parentId === undefined ? undefined : byId.get(current.parentId);
    }
    return names;
  }

  /** A file name not yet used in the folder, ignoring case as macOS and Windows do. */
  private claim(used: Map<string, Set<string>>, folder: string, name: string): string {
    const names: Set<string> = used.get(folder) ?? new Set<string>();
    used.set(folder, names);
    let candidate: string = name;
    for (let count: number = 2; names.has(candidate.toLowerCase()); count++) {
      candidate = `${name} (${String(count)})`;
    }
    names.add(candidate.toLowerCase());
    return candidate;
  }

  private async unusedPath(folder: string, name: string, extension: string): Promise<string> {
    let candidate: string = join(folder, `${name}${extension}`);
    for (let count: number = 2; (await this.files.stat(candidate)) !== undefined; count++) {
      candidate = join(folder, `${name} (${String(count)})${extension}`);
    }
    return candidate;
  }
}
