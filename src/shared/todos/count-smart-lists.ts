import { matchesSmartList } from './matches-smart-list';
import type { SmartListCounts } from './smart-list-counts';
import { SmartListKind } from './smart-list-kind';
import type { Todo } from './todo';

/**
 * Counts the to-dos in each smart list.
 * @param todos Every to-do.
 * @param today Today, as `YYYY-MM-DD`.
 * @returns Returns the counts.
 */
export function countSmartLists(todos: ReadonlyArray<Todo>, today: string): SmartListCounts {
  const count: (kind: SmartListKind) => number = (kind: SmartListKind): number =>
    todos.filter((todo: Todo): boolean => matchesSmartList(todo, kind, today)).length;
  return {
    [SmartListKind.Today]: count(SmartListKind.Today),
    [SmartListKind.Overdue]: count(SmartListKind.Overdue),
    [SmartListKind.Tomorrow]: count(SmartListKind.Tomorrow),
    [SmartListKind.Upcoming]: count(SmartListKind.Upcoming),
    [SmartListKind.Flagged]: count(SmartListKind.Flagged),
    [SmartListKind.Completed]: count(SmartListKind.Completed),
    [SmartListKind.Anytime]: count(SmartListKind.Anytime),
    [SmartListKind.All]: count(SmartListKind.All),
  };
}
