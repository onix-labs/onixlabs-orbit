import type { Todo } from './todo';

/**
 * Whether a to-do still needs doing.
 * @param todo The to-do.
 * @returns Returns `true` when it is neither completed nor archived.
 */
export function isTodoOpen(todo: Todo): boolean {
  return todo.completedAt === undefined && !todo.isArchived;
}
