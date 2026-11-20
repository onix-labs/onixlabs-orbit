import type { TodoListId } from '@shared/todos/todo-list-id';

/**
 * Told which lists changed, so windows reload and linked lists sync.
 */
export type TodosChangedCallback = (listIds: ReadonlyArray<TodoListId>) => void;
