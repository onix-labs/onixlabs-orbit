import type { Todo } from '@shared/todos/todo';

import { TodoField } from '../todo-field';

/**
 * One field of a to-do, in a form two copies can be compared by (as JSON).
 * @param todo The to-do.
 * @param field The field.
 * @returns Returns the value.
 */
export function todoFieldValue(todo: Todo, field: TodoField): unknown {
  switch (field) {
    case TodoField.Title:
      return todo.title;
    case TodoField.Notes:
      return todo.notes;
    case TodoField.Due:
      return todo.due === undefined ? null : [todo.due.date, todo.due.time ?? null, todo.due.timeZone ?? null];
    case TodoField.Reminder:
      return todo.reminderAt ?? null;
    case TodoField.Repeat:
      return todo.repeat ?? null;
    case TodoField.Priority:
      return todo.priority;
    case TodoField.Flagged:
      return todo.isFlagged;
    case TodoField.Completed:
      // Only whether it is done counts: services round completion times differently.
      return todo.completedAt !== undefined;
    case TodoField.Tags:
      return todo.tags;
  }
}
