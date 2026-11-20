import type { NotebookId } from './notebook-id';

/**
 * A new note. Everything is optional: an empty note is the usual start.
 */
export interface CreateNoteRequest {
  readonly notebookId?: NotebookId | undefined;
  readonly title?: string | undefined;
  readonly body?: string | undefined;
  readonly tags?: ReadonlyArray<string> | undefined;
}
