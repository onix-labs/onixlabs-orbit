import type { NoteId } from './note-id';

/**
 * The note a `[[link]]` with this title was chosen to point at.
 */
export interface NoteLinkTarget {
  readonly title: string;
  readonly noteId: NoteId;
}
