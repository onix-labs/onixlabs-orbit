import type { NoteId } from '@shared/notes/note-id';

import type { NoteUpdateMode } from './note-update-mode';

/**
 * What `notes.update-note` is asked.
 */
export interface UpdateNoteInput {
  readonly id: NoteId;
  readonly mode: NoteUpdateMode;
  readonly text?: string | undefined;
  readonly title?: string | undefined;
  readonly tags?: ReadonlyArray<string> | undefined;
}
