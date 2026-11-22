import type { NoteScope } from './note-scope';
import type { NoteSort } from './note-sort';
import type { NotebookId } from './notebook-id';

/**
 * Which notes to list. A notebook includes its sections; a query searches titles, text and tags.
 */
export interface ListNotesRequest {
  readonly scope: NoteScope;
  readonly sort: NoteSort;
  readonly notebookId?: NotebookId | undefined;
  readonly tag?: string | undefined;
  readonly query?: string | undefined;
  readonly limit?: number | undefined;
  /** How many to pass over first, to load a long list a page at a time. */
  readonly offset?: number | undefined;
}
