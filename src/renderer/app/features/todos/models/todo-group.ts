import type { Todo } from '@shared/todos/todo';

/**
 * A run of to-dos shown under one heading, such as Today's overdue ones.
 */
export interface TodoGroup {
  /** Stable across reloads, for tracking and test ids. */
  readonly key: string;
  /** None for the to-dos shown first, without a heading. */
  readonly heading?: string | undefined;
  readonly todos: ReadonlyArray<Todo>;
}
