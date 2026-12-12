import type { Todo } from '@shared/todos/todo';
import type { TodoSection } from '@shared/todos/todo-section';

/**
 * A run of to-dos shown under one heading, such as Today's overdue ones or a section of a list.
 */
export interface TodoGroup {
  /** Stable across reloads, for tracking and test ids. */
  readonly key: string;
  /** None for the to-dos shown first, without a heading. */
  readonly heading?: string | undefined;
  readonly todos: ReadonlyArray<Todo>;
  /** The section it shows, in a list with sections. */
  readonly section?: TodoSection | undefined;
}
