import type { Todo } from '@shared/todos/todo';
import { TodoPriority } from '@shared/todos/todo-priority';

import { TodoField } from '../todo-field';
import { matchSteps } from './match-steps';
import type { RemoteTodo } from './remote-todo';

/**
 * A to-do with one field taken from the service's copy.
 * @param todo Orbit's copy.
 * @param field The field.
 * @param remote The service's copy.
 * @returns Returns the to-do.
 */
export function withRemoteField(todo: Todo, field: TodoField, remote: RemoteTodo): Todo {
  switch (field) {
    case TodoField.Title:
      return remote.title === '' ? todo : { ...todo, title: remote.title };
    case TodoField.Notes:
      return { ...todo, notes: remote.notes ?? '' };
    case TodoField.Due:
      return { ...todo, due: remote.due };
    case TodoField.Reminder:
      return { ...todo, reminderAt: remote.reminderAt };
    case TodoField.Repeat:
      return { ...todo, repeat: remote.repeat };
    case TodoField.Priority:
      return { ...todo, priority: remote.priority ?? TodoPriority.None };
    case TodoField.Flagged:
      return { ...todo, isFlagged: remote.isFlagged ?? false };
    case TodoField.Completed:
      return {
        ...todo,
        completedAt: remote.completedAt === undefined ? undefined : (todo.completedAt ?? remote.completedAt),
      };
    case TodoField.Tags:
      return { ...todo, tags: remote.tags ?? [] };
    case TodoField.Steps:
      return { ...todo, steps: matchSteps(todo.steps, remote.steps ?? []) };
  }
}
