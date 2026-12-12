import type { TodoQuery } from '@shared/todos/todo-query';

/**
 * The key a sidebar entry carries in `data-todo-drop`, saying what a to-do dropped on it does.
 * @param target The list, or the smart list.
 * @returns Returns `list:<id>` or `smart:<kind>`.
 */
export function todoDropKey(target: TodoQuery): string {
  return target.listId === undefined ? `smart:${target.smartList ?? ''}` : `list:${target.listId}`;
}
