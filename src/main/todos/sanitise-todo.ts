import type { Todo } from '@shared/todos/todo';
import { todoSchema } from '@shared/todos/todo-schema';
import type * as z from 'zod';
import type { ZodSafeParseResult } from 'zod';

/**
 * Makes sure a to-do built from an outside service's data passes Orbit's own checks, so one odd
 * value can't stop a whole list from showing: the fields that fail are dropped, the title kept.
 * @param todo The to-do.
 * @returns Returns the to-do as it can be stored.
 */
export function sanitiseTodo(todo: Todo): Todo {
  const checked: ZodSafeParseResult<Todo> = todoSchema.safeParse(todo);
  if (checked.success) {
    return todo;
  }
  const failing: ReadonlySet<PropertyKey> = new Set<PropertyKey>(
    checked.error.issues.map((issue: z.core.$ZodIssue): PropertyKey => issue.path[0] ?? ''),
  );
  return {
    ...todo,
    title: (todo.title.trim() === '' ? 'Untitled' : todo.title).slice(0, 1000),
    notes: failing.has('notes') ? todo.notes.slice(0, 100_000) : todo.notes,
    due: failing.has('due') ? undefined : todo.due,
    reminderAt: failing.has('reminderAt') ? undefined : todo.reminderAt,
    repeat: failing.has('repeat') ? undefined : todo.repeat,
    completedAt: failing.has('completedAt') ? todo.updatedAt : todo.completedAt,
    tags: failing.has('tags') ? [] : todo.tags,
  };
}
