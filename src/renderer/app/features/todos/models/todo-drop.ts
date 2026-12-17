import type { TodoId } from '@shared/todos/todo-id';
import type { TodoQuery } from '@shared/todos/todo-query';

/**
 * A to-do dropped onto the sidebar: onto a list (to move it there), Today or Tomorrow (to make it
 * due that day) or Flagged (to flag it).
 */
export interface TodoDrop {
  readonly todoId: TodoId;
  readonly target: TodoQuery;
}
