import type { Note } from '@shared/notes/note';

/**
 * What `notes.read-note` answers.
 */
export interface ReadNoteOutput {
  readonly found: boolean;
  readonly note: Note | undefined;
}
