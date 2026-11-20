import type { NoteId } from '@shared/notes/note-id';

/**
 * What `notes.read-note` is asked: a note by its id, or by its title.
 */
export interface ReadNoteInput {
  readonly id?: NoteId | undefined;
  readonly title?: string | undefined;
}
