import { formatTime } from './format-time';
import type { PlacedTodo } from './placed-todo';
import type { ShownTodo } from './shown-todo';

/**
 * Labels the to-dos due on a day with their times on the calendar's clock.
 * @param placed The to-dos, placed on the day.
 * @param timeZone The zone the calendar is shown in.
 * @returns Returns them, ready to draw.
 */
export function showTodos(placed: ReadonlyArray<PlacedTodo>, timeZone: string): ReadonlyArray<ShownTodo> {
  return placed.map((item: PlacedTodo): ShownTodo => ({
    key: item.todo.id,
    todo: item.todo,
    time: item.instant === undefined ? '' : formatTime(item.instant, timeZone),
  }));
}
