import { basename, extname } from 'node:path';

import type { Attachment } from '@shared/notes/attachment';
import type { ImportResult } from '@shared/notes/import-result';
import { noteLimits } from '@shared/notes/note-limits';
import { NoteState } from '@shared/notes/note-state';
import type { Notebook } from '@shared/notes/notebook';
import { normalizeTags } from '@shared/notes/normalize-tags';

import type { AttachmentStore } from '../../attachments/attachment-store';
import { ImageTypes } from '../../attachments/image-types';
import type { Clock } from '../../clock';
import { createNoteId } from '../../create-note-id';
import type { NoteFiles } from '../../files/note-files';
import type { NoteStore } from '../../storage/note-store';
import type { NotebookStore } from '../../storage/notebook-store';
import type { EnexNote } from './enex-note';
import type { EnexResource } from './enex-resource';
import { enmlToMarkdown } from './enml-to-markdown';
import { parseEnexNote } from './parse-enex-note';
import { readEnexNotes } from './read-enex-notes';

/** A note's XML holds its pictures in base64; this leaves room for a few large ones. */
const largestNote: number = 150 * 1024 * 1024;

/**
 * Imports Evernote exports (`.enex` files), once: each file becomes a notebook named after it,
 * each note a note with its title, tags and dates, its text turned from ENML into Markdown, and its
 * attached files kept where they were: pictures shown, other files (PDFs, documents) as chips.
 * Checkboxes become tasks. Encrypted text is left out with a line saying so, and the result lists
 * anything left out.
 */
export class EvernoteImporter {
  private readonly types: ImageTypes = new ImageTypes();

  public constructor(
    private readonly files: NoteFiles,
    private readonly notes: NoteStore,
    private readonly notebooks: NotebookStore,
    private readonly attachments: AttachmentStore,
    private readonly clock: Clock,
  ) {}

  public async importFiles(paths: ReadonlyArray<string>): Promise<ImportResult> {
    let notebooks: number = 0;
    let notes: number = 0;
    const kept: Set<string> = new Set<string>();
    const skipped: Array<string> = [];
    for (const path of paths) {
      const fileName: string = basename(path);
      const now: string = this.clock.now().toISOString();
      const name: string = basename(path, extname(path)).trim().slice(0, noteLimits.notebookNameLength) || 'Evernote';
      let notebook: Notebook | undefined = undefined;
      let index: number = 0;
      for await (const xml of readEnexNotes(this.files, path, largestNote)) {
        index++;
        const label: string = `${fileName}, note ${String(index)}`;
        if (xml === undefined) {
          skipped.push(`${label}: too large`);
          continue;
        }
        let note: EnexNote;
        try {
          note = parseEnexNote(xml);
        } catch {
          skipped.push(`${label}: could not be read`);
          continue;
        }
        notebook ??= await this.notebooks.create(name, undefined, now);
        await this.save(note, notebook, `${fileName}, “${note.title || 'Untitled'}”`, kept, skipped);
        notes++;
      }
      if (notebook !== undefined) {
        notebooks++;
      } else if (index === 0) {
        skipped.push(`${fileName}: no notes in it`);
      }
    }
    return { notebooks, notes, attachments: kept.size, skipped };
  }

  private async save(
    note: EnexNote,
    notebook: Notebook,
    label: string,
    kept: Set<string>,
    skipped: Array<string>,
  ): Promise<void> {
    const byHash: Map<string, string> = new Map<string, string>();
    for (const resource of note.resources) {
      byHash.set(resource.hash, await this.markdownFor(resource, label, kept, skipped));
    }
    const text: string = enmlToMarkdown(note.enml, (hash: string): string => byHash.get(hash) ?? '');
    const source: string =
      note.sourceUrl === undefined
        ? ''
        : `\n[Source](${note.sourceUrl.replaceAll(' ', '%20').replaceAll('(', '%28').replaceAll(')', '%29')})\n`;
    const body: string = `${text}${source}`.slice(0, noteLimits.bodyLength);
    const now: string = this.clock.now().toISOString();
    const createdAt: string = note.createdAt ?? note.updatedAt ?? now;
    const updatedAt: string = note.updatedAt !== undefined && note.updatedAt > createdAt ? note.updatedAt : createdAt;
    await this.notes.save({
      id: createNoteId(),
      notebookId: notebook.id,
      customTitle: note.title.slice(0, noteLimits.titleLength),
      body,
      tags: normalizeTags(note.tags),
      isPinned: false,
      state: NoteState.Active,
      createdAt,
      updatedAt,
      trashedAt: undefined,
    });
  }

  /** A picture is kept and shown in place; any other file is kept as a chip with its name. */
  private async markdownFor(
    resource: EnexResource,
    label: string,
    kept: Set<string>,
    skipped: Array<string>,
  ): Promise<string> {
    const name: string = resource.fileName.replace(/[[\]\n]/g, '') || this.nameFor(resource);
    try {
      const attachment: Attachment = await this.attachments.addBytes(name, resource.bytes);
      kept.add(attachment.id);
      return attachment.mediaType.startsWith('image/')
        ? `![${name.replace(/\.[^.]+$/, '')}](attachment:${attachment.id})`
        : `[${name}](attachment:${attachment.id})`;
    } catch {
      skipped.push(`${label}: ${name} is too large`);
      return `*(${name} was left out: too large)*`;
    }
  }

  /** A name for a file Evernote kept without one, from its kind. */
  private nameFor(resource: EnexResource): string {
    const extension: string | undefined =
      this.types.extensionFor(resource.mediaType) ?? (resource.mediaType === 'application/pdf' ? 'pdf' : undefined);
    return extension === undefined ? 'attachment' : `attachment.${extension}`;
  }
}
