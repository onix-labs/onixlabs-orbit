import type { NoteId } from '@shared/notes/note-id';

/**
 * One note's Markdown file in a folder of notes.
 */
export interface PlannedNoteFile {
  readonly noteId: NoteId;
  /** The folders from the top down (notebooks and sections), then the file's name with `.md`. */
  readonly path: ReadonlyArray<string>;
  readonly content: string;
}
