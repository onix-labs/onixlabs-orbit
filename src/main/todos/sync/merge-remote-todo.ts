import type { Todo } from '@shared/todos/todo';

import type { FieldTimes } from '../field-times';
import type { TodoField } from '../todo-field';
import type { MergedTodo } from './merged-todo';
import type { RemoteTodo } from './remote-todo';
import { todoFieldValue } from './todo-field-value';
import { withRemoteField } from './with-remote-field';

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
    // A field Orbit has no time for (one a newer Orbit started syncing) last changed no later than
    // the to-do itself did.
    const localTime: string = fieldTimes[field] ?? local.updatedAt;
    if (remote.updatedAt <= localTime) {
      continue;
    }
    const next: Todo = withRemoteField(todo, field, remote);
    if (JSON.stringify(todoFieldValue(next, field)) !== JSON.stringify(todoFieldValue(todo, field))) {
      todo = next;
      isChanged = true;
    }
    times[field] = remote.updatedAt;
  }
  return { todo: isChanged ? { ...todo, updatedAt: now } : todo, fieldTimes: times, isChanged };
}
