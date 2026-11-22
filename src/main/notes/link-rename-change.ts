import type { NoteId } from '@shared/notes/note-id';

/**
 * One linking note a rename changed: its text before and after.
 */
export interface LinkRenameChange {
  readonly noteId: NoteId;
  readonly before: string;
  readonly after: string;
}
