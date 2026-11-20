import type { NoteId } from './note-id';

/**
 * Tells windows that notes changed outside them (an agent, another window, an import), so they
 * can refresh.
 */
export interface NotesChanged {
  /** The note that changed, or `undefined` when many did. */
  readonly noteId: NoteId | undefined;
}
