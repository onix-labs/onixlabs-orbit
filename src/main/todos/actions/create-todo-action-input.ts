import type { TodoDraft } from '@shared/todos/todo-draft';
import type { TodoListId } from '@shared/todos/todo-list-id';

/**
 * The input of `todos.create-todo`: the list defaults to the first one.
 */
export interface CreateTodoActionInput {
  readonly listId?: TodoListId | undefined;
  readonly todo: TodoDraft;
}
