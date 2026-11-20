import type { Notebook } from '@shared/notes/notebook';

/**
 * A notebook in the sidebar's tree, with how deep it sits.
 */
export interface NotebookNode {
  readonly notebook: Notebook;
  readonly depth: number;
}
