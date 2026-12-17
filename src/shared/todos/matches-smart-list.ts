import { addDays } from './add-days';
import { hasTodoStarted } from './has-todo-started';
import { isTodoOpen } from './is-todo-open';
import { SmartListKind } from './smart-list-kind';
import type { Todo } from './todo';

/**
 * Whether a to-do belongs in a smart list.
 * @param todo The to-do.
 * @param kind The smart list.
 * @param today Today, as `YYYY-MM-DD` on the computer's calendar.
 * @returns Returns `true` when it does.
 */
export function matchesSmartList(todo: Todo, kind: SmartListKind, today: string): boolean {
  const isDated: boolean = isTodoOpen(todo) && hasTodoStarted(todo, today) && todo.due !== undefined;
  switch (kind) {
    case SmartListKind.Today:
      return isDated && todo.due !== undefined && todo.due.date <= today;
    case SmartListKind.Overdue:
      return isDated && todo.due !== undefined && todo.due.date < today;
    case SmartListKind.Tomorrow:
      return isDueTomorrow(todo, addDays(today, 1));
    case SmartListKind.Upcoming:
      return isDated && todo.due !== undefined && todo.due.date > today;
    case SmartListKind.Anytime:
      return isTodoOpen(todo) && !isDated;
    case SmartListKind.Flagged:
      return isTodoOpen(todo) && todo.isFlagged;
    case SmartListKind.Completed:
      return !isTodoOpen(todo);
    case SmartListKind.All:
      return isTodoOpen(todo);
  }
}

// Tomorrow shows the day ahead as it will be, so a to-do that starts tomorrow belongs there too.
function isDueTomorrow(todo: Todo, tomorrow: string): boolean {
  return isTodoOpen(todo) && hasTodoStarted(todo, tomorrow) && todo.due?.date === tomorrow;
}
