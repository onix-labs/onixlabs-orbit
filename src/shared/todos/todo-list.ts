import type { TodoListColour } from './todo-list-colour';
import type { TodoListId } from './todo-list-id';
import type { TodoListLink } from './todo-list-link';

/**
 * One of Orbit's own to-do lists, optionally linked to one outside service.
 */
export interface TodoList {
  readonly id: TodoListId;
  readonly name: string;
  readonly colour: TodoListColour;
  /** A Tabler icon name, such as `list` or `shopping-cart`. */
  readonly icon: string;
  readonly order: number;
  readonly link?: TodoListLink | undefined;
  readonly createdAt: string;
  readonly updatedAt: string;
}
