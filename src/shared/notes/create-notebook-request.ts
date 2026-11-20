import type { NotebookId } from './notebook-id';

/**
 * A new notebook, or a section inside one.
 */
export interface CreateNotebookRequest {
  readonly name: string;
  readonly parentId?: NotebookId | undefined;
}
