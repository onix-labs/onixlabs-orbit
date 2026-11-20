import type { NoteId } from './note-id';

/**
 * An earlier version of a note, kept so a change can be undone after the fact.
 */
export interface NoteRevision {
  readonly id: number;
  readonly noteId: NoteId;
  readonly title: string;
  readonly createdAt: string;
  readonly wordCount: number;
}
