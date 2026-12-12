import type { NotebookId } from './notebook-id';

/**
 * A new note made from a template, in a notebook or in none.
 */
export interface CreateFromTemplateRequest {
  readonly templateId: number;
  readonly notebookId?: NotebookId | undefined;
}
