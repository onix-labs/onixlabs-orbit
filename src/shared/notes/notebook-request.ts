import type { NotebookId } from './notebook-id';

/**
 * A request about one notebook.
 */
export interface NotebookRequest {
  readonly id: NotebookId;
}
