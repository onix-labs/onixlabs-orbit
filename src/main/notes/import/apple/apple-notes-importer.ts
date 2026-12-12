import type { Attachment } from '@shared/notes/attachment';
import type { ImportResult } from '@shared/notes/import-result';
import { noteLimits } from '@shared/notes/note-limits';
import { NoteState } from '@shared/notes/note-state';
import type { Notebook } from '@shared/notes/notebook';
import type { NotebookId } from '@shared/notes/notebook-id';
import type { ZodSafeParseResult } from 'zod';

import type { AttachmentStore } from '../../attachments/attachment-store';
import type { Clock } from '../../clock';
import { createNoteId } from '../../create-note-id';
import { NotesError } from '../../notes-error';
import type { NoteStore } from '../../storage/note-store';
import type { NotebookStore } from '../../storage/notebook-store';
import { htmlToMarkdown } from '../html-to-markdown';
import type { AppleNoteBody } from './apple-note-body';
import { appleNoteBodySchema } from './apple-note-body-schema';
import type { AppleNoteListing } from './apple-note-listing';
import { appleNoteListingSchema } from './apple-note-listing-schema';
import { appleNotesScripts } from './apple-notes-scripts';
import type { NotesScriptRunner } from './notes-script-runner';

/** How many notes' text is asked for at once, so no one answer grows too large. */
const batchSize: number = 25;
/** Apple's own name for the folder of deleted notes, in English; its notes are not imported. */
const deletedFolder: string = 'Recently Deleted';
const embeddedPicture: RegExp = /!\[([^\]]*)\]\((data:image\/[a-z0-9.+-]+;base64,[A-Za-z0-9+/=]+)\)/gi;
const markdownDecoration: RegExp = /^[#\s*_]+|[*_\s]+$/g;

/**
 * Imports the notes in the Notes app on this Mac, once, through its scripting interface (Apple
 * offers no export). What comes across: each note's title, text (headings, emphasis, lists, links,
 * tables) and dates, its folders as notebooks under "Apple Notes" (one section per account when
 * there are several), and pictures Notes puts in the note's text. What does not, as Notes never
 * gives them to scripts: drawings and sketches, scanned documents, PDFs and other attachments,
 * whether a checklist item is ticked (checklists come as plain lists), and tags (kept as `#text`).
 * Locked notes cannot be read without their password and are left out and listed, as are notes in
 * Recently Deleted.
 */
export class AppleNotesImporter {
  public constructor(
    private readonly platform: string,
    private readonly runner: NotesScriptRunner,
    private readonly notes: NoteStore,
    private readonly notebooks: NotebookStore,
    private readonly attachments: AttachmentStore,
    private readonly clock: Clock,
  ) {}

  public get isAvailable(): boolean {
    return this.platform === 'darwin';
  }

  public async importAll(): Promise<ImportResult> {
    if (!this.isAvailable) {
      throw new NotesError('Apple Notes can only be imported on a Mac.');
    }
    const listed: ReadonlyArray<AppleNoteListing> = await this.list();
    const skipped: Array<string> = [];
    const wanted: Array<AppleNoteListing> = [];
    for (const note of listed) {
      if (note.folder[0] === deletedFolder) {
        continue;
      }
      if (note.isLocked) {
        skipped.push(`${note.name || 'Untitled'}: locked`);
      } else {
        wanted.push(note);
      }
    }
    const accounts: ReadonlySet<string> = new Set<string>(wanted.map((note: AppleNoteListing): string => note.account));
    const folders: Map<string, NotebookId> = new Map<string, NotebookId>();
    const kept: Set<string> = new Set<string>();
    let imported: number = 0;
    for (let start: number = 0; start < wanted.length; start += batchSize) {
      const batch: ReadonlyArray<AppleNoteListing> = wanted.slice(start, start + batchSize);
      const bodies: ReadonlyMap<string, string> = await this.bodiesOf(batch);
      for (const note of batch) {
        const html: string | undefined = bodies.get(note.id);
        if (html === undefined) {
          skipped.push(`${note.name || 'Untitled'}: could not be read`);
          continue;
        }
        const path: ReadonlyArray<string> = accounts.size > 1 ? [note.account, ...note.folder] : note.folder;
        const notebookId: NotebookId = await this.notebookFor(path, folders);
        await this.save(note, html, notebookId, kept, skipped);
        imported++;
      }
    }
    const notebooks: number = folders.size;
    return { notebooks, notes: imported, attachments: kept.size, skipped };
  }

  private async list(): Promise<ReadonlyArray<AppleNoteListing>> {
    const parsed: ZodSafeParseResult<ReadonlyArray<AppleNoteListing>> = appleNoteListingSchema.safeParse(
      this.json(await this.runner.run(appleNotesScripts.list, {})),
    );
    if (!parsed.success) {
      throw new NotesError('Apple Notes answered with something unexpected.');
    }
    return parsed.data;
  }

  private async bodiesOf(batch: ReadonlyArray<AppleNoteListing>): Promise<ReadonlyMap<string, string>> {
    const ids: ReadonlyArray<string> = batch.map((note: AppleNoteListing): string => note.id);
    const parsed: ZodSafeParseResult<ReadonlyArray<AppleNoteBody>> = appleNoteBodySchema.safeParse(
      this.json(await this.runner.run(appleNotesScripts.bodies, { ids })),
    );
    if (!parsed.success) {
      return new Map<string, string>();
    }
    return new Map<string, string>(parsed.data.map((each: AppleNoteBody): [string, string] => [each.id, each.body]));
  }

  private json(text: string): unknown {
    try {
      return JSON.parse(text);
    } catch (error: unknown) {
      throw new NotesError('Apple Notes answered with something unexpected.', { cause: error });
    }
  }

  private async save(
    note: AppleNoteListing,
    html: string,
    notebookId: NotebookId,
    kept: Set<string>,
    skipped: Array<string>,
  ): Promise<void> {
    const title: string = note.name.trim().slice(0, noteLimits.titleLength);
    let body: string = this.withoutTitleLine(htmlToMarkdown(html), title);
    const replacements: Map<string, string> = new Map<string, string>();
    for (const match of body.matchAll(embeddedPicture)) {
      const whole: string = match[0];
      const alt: string = match[1] ?? '';
      const dataUrl: string | undefined = match[2];
      if (dataUrl === undefined || replacements.has(whole)) {
        continue;
      }
      try {
        const attachment: Attachment = await this.attachments.addDataUrl(alt === '' ? 'picture' : alt, dataUrl);
        kept.add(attachment.id);
        replacements.set(whole, `![${alt}](attachment:${attachment.id})`);
      } catch {
        skipped.push(`${title || 'Untitled'}: a picture could not be kept`);
        replacements.set(whole, '');
      }
    }
    for (const [from, to] of replacements) {
      body = body.split(from).join(to);
    }
    const updatedAt: string = note.updatedAt < note.createdAt ? note.createdAt : note.updatedAt;
    await this.notes.save({
      id: createNoteId(),
      notebookId,
      customTitle: title,
      body: body.slice(0, noteLimits.bodyLength),
      tags: [],
      isPinned: false,
      state: NoteState.Active,
      createdAt: note.createdAt,
      updatedAt,
      trashedAt: undefined,
    });
  }

  /** Notes repeats a note's name as its first line; the title already says it. */
  private withoutTitleLine(markdown: string, title: string): string {
    const [first, ...rest]: ReadonlyArray<string> = markdown.split('\n');
    const plain: string = (first ?? '').replace(markdownDecoration, '');
    return plain !== '' && plain === title ? rest.join('\n').replace(/^\n+/, '') : markdown;
  }

  /** The notebook for a folder path, under one "Apple Notes" notebook, made as needed. */
  private async notebookFor(path: ReadonlyArray<string>, folders: Map<string, NotebookId>): Promise<NotebookId> {
    let parent: NotebookId | undefined = undefined;
    const now: string = this.clock.now().toISOString();
    for (const [depth, name] of ['Apple Notes', ...path].entries()) {
      const key: string = JSON.stringify(['Apple Notes', ...path].slice(0, depth + 1));
      const known: NotebookId | undefined = folders.get(key);
      if (known !== undefined) {
        parent = known;
        continue;
      }
      const notebook: Notebook = await this.notebooks.create(
        name.trim().slice(0, noteLimits.notebookNameLength) || 'Untitled',
        parent,
        now,
      );
      folders.set(key, notebook.id);
      parent = notebook.id;
    }
    if (parent === undefined) {
      throw new NotesError('No notebook was made.');
    }
    return parent;
  }
}
