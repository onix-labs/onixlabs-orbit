import type { SmartListCounts } from './smart-list-counts';
import type { TodoListSummary } from './todo-list-summary';

/**
 * What the sidebar shows: every list in order, the smart lists' counts and every tag in use.
 */
export interface TodosOverview {
  readonly lists: ReadonlyArray<TodoListSummary>;
  readonly counts: SmartListCounts;
  readonly tags: ReadonlyArray<string>;
}
