import type { AttachmentId } from '@shared/notes/attachment-id';

import type { PlannedNoteFile } from './planned-note-file';

/**
 * What a folder of notes holds: a Markdown file per note, and the pictures they show, which go in
 * an `attachments` folder at the top.
 */
export interface NotesFolderPlan {
  readonly files: ReadonlyArray<PlannedNoteFile>;
  readonly images: ReadonlySet<AttachmentId>;
}
