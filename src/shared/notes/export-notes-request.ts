import type { NotebookId } from './notebook-id';

/**
 * Exports a notebook (with its sections), or every note when no notebook is given.
 */
export interface ExportNotesRequest {
  readonly notebookId?: NotebookId | undefined;
}
