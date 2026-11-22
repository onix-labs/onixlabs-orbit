import type { NoteId } from './note-id';

/**
 * What renaming a note did to the `[[links]]` pointing at it.
 */
export interface LinksRenamed {
  /** Names this change, to undo it. */
  readonly renameId: string;
  readonly noteId: NoteId;
  readonly from: string;
  readonly to: string;
  /** How many notes had their links brought up to date. */
  readonly notes: number;
}
