import type { SmartListCounts } from './smart-list-counts';
import type { TodoListSummary } from './todo-list-summary';
import type { TodoSection } from './todo-section';

/**
 * What the sidebar shows: every list in order, the smart lists' counts and every tag in use; and
 * every list's sections, in order, for the list showing.
 */
export interface TodosOverview {
  readonly lists: ReadonlyArray<TodoListSummary>;
  readonly sections: ReadonlyArray<TodoSection>;
  readonly counts: SmartListCounts;
  readonly tags: ReadonlyArray<string>;
}
