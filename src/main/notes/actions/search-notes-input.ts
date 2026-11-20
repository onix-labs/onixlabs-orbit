import type { NotebookId } from '@shared/notes/notebook-id';

/**
 * What `notes.search-notes` is asked.
 */
export interface SearchNotesInput {
  readonly query: string;
  readonly notebookId?: NotebookId | undefined;
  readonly tag?: string | undefined;
  readonly limit?: number | undefined;
}
