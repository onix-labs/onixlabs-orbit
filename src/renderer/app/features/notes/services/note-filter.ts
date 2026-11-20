import type { NoteScope } from '@shared/notes/note-scope';
import type { NotebookId } from '@shared/notes/notebook-id';

/**
 * What the note list is showing: everyday, pinned, archived or trashed notes, optionally only in
 * one notebook or with one tag.
 */
export interface NoteFilter {
  readonly scope: NoteScope;
  readonly notebookId: NotebookId | undefined;
  readonly tag: string | undefined;
}
