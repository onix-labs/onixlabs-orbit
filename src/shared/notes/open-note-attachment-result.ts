import type { NoteAttachmentRisk } from './note-attachment-risk';

/**
 * How opening a note's attachment went: opened, or held back until the user confirms the risk named.
 */
export interface OpenNoteAttachmentResult {
  readonly isOpened: boolean;
  readonly risk?: NoteAttachmentRisk | undefined;
}
