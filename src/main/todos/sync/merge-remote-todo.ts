import type { Todo } from '@shared/todos/todo';
import { TodoPriority } from '@shared/todos/todo-priority';

import type { FieldTimes } from '../field-times';
import { TodoField } from '../todo-field';
import type { MergedTodo } from './merged-todo';
import type { RemoteTodo } from './remote-todo';

/**
 * Merges a service's copy of a to-do into Orbit's, field by field: the side that changed a field
 * last wins it. The service only says when the whole to-do last changed, so that time stands for
 * each of its fields. Fields the service doesn't keep are never touched.
 * @param local Orbit's copy.
 * @param fieldTimes When each of Orbit's fields last changed.
 * @param remote The service's copy.
 * @param fields The fields the service keeps.
 * @param now When, for a completion the service didn't date.
 * @returns Returns the merged to-do.
 */
export function mergeRemoteTodo(
  local: Todo,
  fieldTimes: FieldTimes,
  remote: RemoteTodo,
  fields: ReadonlySet<TodoField>,
  now: string,
): MergedTodo {
  let todo: Todo = local;
  const times: Partial<Record<TodoField, string>> = { ...fieldTimes };
  let isChanged: boolean = false;
  for (const field of fields) {
    const localTime: string = fieldTimes[field] ?? '';
    if (remote.updatedAt <= localTime) {
      continue;
    }
    const next: Todo = withRemoteField(todo, field, remote);
    if (JSON.stringify(valueOf(next, field)) !== JSON.stringify(valueOf(todo, field))) {
      todo = next;
      isChanged = true;
    }
    times[field] = remote.updatedAt;
  }
  return { todo: isChanged ? { ...todo, updatedAt: now } : todo, fieldTimes: times, isChanged };
}

function valueOf(todo: Todo, field: TodoField): unknown {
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

function withRemoteField(todo: Todo, field: TodoField, remote: RemoteTodo): Todo {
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
  }
}
