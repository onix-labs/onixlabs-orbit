import type { Todo } from './todo';

/**
 * Orders to-dos by when they are due (those with no due day last), then by their place in their
 * list, for smart lists that mix lists.
 * @param first One to-do.
 * @param second Another.
 * @returns Returns a negative number when `first` comes first.
 */
export function compareTodosByDue(first: Todo, second: Todo): number {
  const firstKey: string = first.due === undefined ? '9999' : `${first.due.date}T${first.due.time ?? '99:99'}`;
  const secondKey: string = second.due === undefined ? '9999' : `${second.due.date}T${second.due.time ?? '99:99'}`;
  if (firstKey !== secondKey) {
    return firstKey < secondKey ? -1 : 1;
  }
  return first.order - second.order;
}
