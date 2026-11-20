import type { NoteRevision } from './note-revision';

/**
 * An earlier version of a note with its text.
 */
export interface NoteRevisionDetail extends NoteRevision {
  readonly customTitle: string;
  readonly body: string;
}
