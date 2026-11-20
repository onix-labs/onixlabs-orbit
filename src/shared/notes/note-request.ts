import type { NoteId } from './note-id';

/**
 * A request about one note.
 */
export interface NoteRequest {
  readonly id: NoteId;
}
