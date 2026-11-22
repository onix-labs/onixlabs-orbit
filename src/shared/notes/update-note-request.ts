import type { NoteLinkTarget } from './note-link-target';
import type { NoteId } from './note-id';
import type { NotebookId } from './notebook-id';

/**
 * A change to a note. Fields left out keep their value.
 */
export interface UpdateNoteRequest {
  readonly id: NoteId;
  readonly title?: string | undefined;
  readonly body?: string | undefined;
  readonly tags?: ReadonlyArray<string> | undefined;
  readonly notebookId?: NotebookId | undefined;
  readonly isPinned?: boolean | undefined;
  /**
   * `true` when the user saved or left the note, rather than an autosave while typing: keeps a
   * revision and tells agents the note was saved.
   */
  readonly checkpoint?: boolean | undefined;
  /** The notes `[[links]]` were chosen to point at, where two notes share a title. */
  readonly linkTargets?: ReadonlyArray<NoteLinkTarget> | undefined;
}
