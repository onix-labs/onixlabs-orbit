import type { NoteId } from './note-id';
/**
 * Finds a note by its title, as a `[[link]]` names it.
 */
export interface FindNoteRequest {
  readonly title: string;
  /** The note the link is in: its link keeps the note it points at, even after a rename. */
  readonly fromNoteId?: NoteId | undefined;
}
