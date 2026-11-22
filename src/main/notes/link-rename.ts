import type { NoteId } from '@shared/notes/note-id';

import type { LinkRenameChange } from './link-rename-change';

/**
 * A rename's link changes, kept so the rename can be undone as one step.
 */
export interface LinkRename {
  readonly noteId: NoteId;
  /** The title the links had, as written in one of them. */
  readonly from: string;
  readonly sources: ReadonlyArray<LinkRenameChange>;
}
