import { posix } from 'node:path';

import type { AttachmentId } from '@shared/notes/attachment-id';
import { isAttachmentId } from '@shared/notes/is-attachment-id';
import type { Note } from '@shared/notes/note';
import type { Notebook } from '@shared/notes/notebook';
import type { NotebookId } from '@shared/notes/notebook-id';

import { noteFrontMatter } from './note-front-matter';
import type { NotesFolderPlan } from './notes-folder-plan';
import type { PlannedNoteFile } from './planned-note-file';
import { safeFileName } from './safe-file-name';

const attachmentReference: RegExp = /\(attachment:([0-9a-f]{64}\.[a-z0-9]{1,10})\)/g;

/**
 * Lays notes out as a folder of Markdown files, for an export and for the plain-file copy kept in
 * step with the notes: notebooks and sections as folders, a file per note named from its title
 * (made safe, so a title with `/` or `..` can never name a path outside), front matter at the
 * top, and `attachment:` pictures pointed at the `attachments` folder. Two notes with one name in
 * a folder get a number in the order the notes come (by title, then the order they were made), so
 * the names stay put between runs.
 */
export class NotesFolderPlanner {
  /**
   * @param notes The notes, by title and then the order they were made.
   * @param notebooks Every notebook.
   * @param top The notebook at the top of the folder, or `undefined` for every note.
   * @returns Returns the plan.
   */
  public plan(
    notes: ReadonlyArray<Note>,
    notebooks: ReadonlyArray<Notebook>,
    top: NotebookId | undefined,
  ): NotesFolderPlan {
    const byId: ReadonlyMap<NotebookId, Notebook> = new Map<NotebookId, Notebook>(
      notebooks.map((notebook: Notebook): [NotebookId, Notebook] => [notebook.id, notebook]),
    );
    const used: Map<string, Set<string>> = new Map<string, Set<string>>();
    const images: Set<AttachmentId> = new Set<AttachmentId>();
    const files: Array<PlannedNoteFile> = notes.map((note: Note): PlannedNoteFile => {
      const segments: ReadonlyArray<string> = this.segmentsOf(note.notebookId, byId, top);
      const name: string = this.claim(used, segments.join('/'), safeFileName(note.title));
      const toAttachments: string =
        segments.length === 0 ? 'attachments' : `${'../'.repeat(segments.length)}attachments`;
      const body: string = this.relink(note.body, toAttachments, images);
      return { noteId: note.id, path: [...segments, `${name}.md`], content: `${noteFrontMatter(note)}${body}` };
    });
    return { files, images };
  }

  /**
   * Points `attachment:` images at copies in `folder`, collecting the ids to copy.
   * @param body The note's text.
   * @param folder Where the copies are, relative to the note's file.
   * @param images Receives the ids.
   * @returns Returns the text.
   */
  public relink(body: string, folder: string, images: Set<AttachmentId>): string {
    return body.replace(attachmentReference, (whole: string, id: string): string => {
      if (!isAttachmentId(id)) {
        return whole;
      }
      images.add(id);
      return `(${posix.join(folder, id)})`;
    });
  }

  /** The folders from the top notebook down to a note's notebook. */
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
}
