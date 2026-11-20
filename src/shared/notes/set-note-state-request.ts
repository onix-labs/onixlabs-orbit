import type { NoteId } from './note-id';
import type { NoteState } from './note-state';

/**
 * Archives, trashes or restores a note.
 */
export interface SetNoteStateRequest {
  readonly id: NoteId;
  readonly state: NoteState;
}
