import type { NoteId } from './note-id';

/**
 * Puts an earlier version of a note back. The version it replaces is kept as a revision too.
 */
export interface RestoreRevisionRequest {
  readonly noteId: NoteId;
  readonly revisionId: number;
}
