import type { TodoDraft } from './todo-draft';
import type { TodoListColour } from './todo-list-colour';

/**
 * A list read from a file, ready to become a new Orbit list.
 */
export interface ImportedTodoList {
  readonly name: string;
  readonly colour?: TodoListColour | undefined;
  readonly icon?: string | undefined;
  readonly todos: ReadonlyArray<TodoDraft>;
}
