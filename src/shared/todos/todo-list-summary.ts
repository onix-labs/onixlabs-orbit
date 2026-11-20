import type { TodoList } from './todo-list';

/**
 * A list with how many of its to-dos are still open, for the sidebar.
 */
export interface TodoListSummary extends TodoList {
  readonly openCount: number;
}
