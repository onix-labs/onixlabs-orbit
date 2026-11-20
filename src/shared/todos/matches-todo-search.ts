import type { Todo } from './todo';
import type { TodoStep } from './todo-step';

/**
 * Whether a to-do matches what the user searched for: every word must appear in its title, notes,
 * tags or steps, ignoring case.
 * @param todo The to-do.
 * @param search The words.
 * @returns Returns `true` when it matches, and always for an empty search.
 */
export function matchesTodoSearch(todo: Todo, search: string): boolean {
  const words: ReadonlyArray<string> = search.toLocaleLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) {
    return true;
  }
  const text: string = [
    todo.title,
    todo.notes,
    ...todo.tags.map((tag: string): string => `#${tag}`),
    ...todo.steps.map((step: TodoStep): string => step.title),
  ]
    .join('\n')
    .toLocaleLowerCase();
  return words.every((word: string): boolean => text.includes(word));
}
