import type { TodoFileFormat } from './todo-file-format';
import type { TodoListId } from './todo-list-id';

/**
 * Saves to-dos to a file the user picks: one list, or every list.
 */
export interface ExportTodosRequest {
  readonly format: TodoFileFormat;
  readonly listId?: TodoListId | undefined;
}
