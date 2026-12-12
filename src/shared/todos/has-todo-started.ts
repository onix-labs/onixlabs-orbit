import type { Todo } from './todo';

/**
 * Whether a to-do's start date has come, so it belongs in the dated lists.
 * @param todo The to-do.
 * @param today Today, as `YYYY-MM-DD`.
 * @returns Returns `true` when it has no start date or the day has come.
 */
export function hasTodoStarted(todo: Todo, today: string): boolean {
  return todo.startDate === undefined || todo.startDate <= today;
}
