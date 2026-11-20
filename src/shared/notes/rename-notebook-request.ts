import type { NotebookId } from './notebook-id';

/**
 * A new name for a notebook.
 */
export interface RenameNotebookRequest {
  readonly id: NotebookId;
  readonly name: string;
}
