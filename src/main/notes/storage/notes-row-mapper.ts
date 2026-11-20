import { isAttachmentId } from '@shared/notes/is-attachment-id';
import { isNoteId } from '@shared/notes/is-note-id';
import { isNotebookId } from '@shared/notes/is-notebook-id';
import type { Attachment } from '@shared/notes/attachment';
import type { AttachmentId } from '@shared/notes/attachment-id';
import type { Note } from '@shared/notes/note';
import type { NoteId } from '@shared/notes/note-id';
import type { NoteRevision } from '@shared/notes/note-revision';
import type { NoteRevisionDetail } from '@shared/notes/note-revision-detail';
import { NoteState } from '@shared/notes/note-state';
import type { NoteSummary } from '@shared/notes/note-summary';
import type { Notebook } from '@shared/notes/notebook';
import type { NotebookId } from '@shared/notes/notebook-id';

import type { SqliteRow } from '../../storage/sqlite-row';
import { StorageError } from '../../storage/storage-error';

const states: ReadonlyArray<NoteState> = [NoteState.Active, NoteState.Archived, NoteState.Trashed];

/**
 * Turns the notes tables' rows into models, checking every column, so a damaged row fails loudly
 * instead of reaching a window half-formed.
 */
export class NotesRowMapper {
  public summary(row: SqliteRow): NoteSummary {
    return {
      id: this.noteId(row, 'id'),
      notebookId: this.optionalNotebookId(row, 'notebook_id'),
      title: this.text(row, 'title'),
      preview: this.text(row, 'preview'),
      tags: this.tags(row),
      isPinned: this.number(row, 'is_pinned') !== 0,
      state: this.state(row),
      createdAt: this.text(row, 'created_at'),
      updatedAt: this.text(row, 'updated_at'),
      trashedAt: this.optionalText(row, 'trashed_at'),
      wordCount: this.number(row, 'word_count'),
    };
  }

  public note(row: SqliteRow): Note {
    return { ...this.summary(row), customTitle: this.text(row, 'custom_title'), body: this.text(row, 'body') };
  }

  public notebook(row: SqliteRow): Notebook {
    const id: NotebookId | undefined = this.optionalNotebookId(row, 'id');
    if (id === undefined) {
      throw new StorageError('A notebook row has no id.');
    }
    return {
      id,
      parentId: this.optionalNotebookId(row, 'parent_id'),
      name: this.text(row, 'name'),
      noteCount: this.number(row, 'note_count'),
      createdAt: this.text(row, 'created_at'),
      updatedAt: this.text(row, 'updated_at'),
    };
  }

  public revision(row: SqliteRow): NoteRevision {
    return {
      id: this.number(row, 'id'),
      noteId: this.noteId(row, 'note_id'),
      title: this.text(row, 'title'),
      createdAt: this.text(row, 'created_at'),
      wordCount: this.number(row, 'word_count'),
    };
  }

  public revisionDetail(row: SqliteRow): NoteRevisionDetail {
    return { ...this.revision(row), customTitle: this.text(row, 'custom_title'), body: this.text(row, 'body') };
  }

  public attachment(row: SqliteRow): Attachment {
    const id: unknown = row['id'];
    if (!isAttachmentId(id)) {
      throw new StorageError('An attachment row has an invalid id.');
    }
    const attachmentId: AttachmentId = id;
    return {
      id: attachmentId,
      fileName: this.text(row, 'file_name'),
      mediaType: this.text(row, 'media_type'),
      size: this.number(row, 'size'),
    };
  }

  public noteId(row: SqliteRow, key: string): NoteId {
    const value: unknown = row[key];
    if (!isNoteId(value)) {
      throw new StorageError(`Column ${key} is not a note id.`);
    }
    return value;
  }

  public text(row: SqliteRow, key: string): string {
    const value: unknown = row[key];
    if (typeof value !== 'string') {
      throw new StorageError(`Column ${key} is not text.`);
    }
    return value;
  }

  public number(row: SqliteRow, key: string): number {
    const value: unknown = row[key];
    if (typeof value === 'bigint') {
      return Number(value);
    }
    if (typeof value !== 'number') {
      throw new StorageError(`Column ${key} is not a number.`);
    }
    return value;
  }

  private optionalText(row: SqliteRow, key: string): string | undefined {
    const value: unknown = row[key];
    return value === null || value === undefined ? undefined : this.text(row, key);
  }

  private optionalNotebookId(row: SqliteRow, key: string): NotebookId | undefined {
    const value: unknown = row[key];
    if (value === null || value === undefined) {
      return undefined;
    }
    if (!isNotebookId(value)) {
      throw new StorageError(`Column ${key} is not a notebook id.`);
    }
    return value;
  }

  private state(row: SqliteRow): NoteState {
    const value: string = this.text(row, 'state');
    const state: NoteState | undefined = states.find((candidate: NoteState): boolean => candidate.valueOf() === value);
    if (state === undefined) {
      throw new StorageError(`A note has an unknown state, ${value}.`);
    }
    return state;
  }

  private tags(row: SqliteRow): ReadonlyArray<string> {
    const parsed: unknown = JSON.parse(this.text(row, 'tags'));
    return Array.isArray(parsed) ? parsed.filter((tag: unknown): tag is string => typeof tag === 'string') : [];
  }
}
