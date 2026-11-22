import type { Todo } from '@shared/todos/todo';

import type { FieldTimes } from '../field-times';
import type { TodoField } from '../todo-field';
import type { MergedTodo } from './merged-todo';
import type { RemoteTodo } from './remote-todo';
import type { SyncBase } from './sync-base';
import { todoFieldValue } from './todo-field-value';
import { withRemoteField } from './with-remote-field';

/**
 * Merges a service's copy of a to-do into Orbit's by what each side changed since they last
 * agreed (the base), never by comparing this computer's clock with the service's: a field only
 * the service changed takes the service's value; one only Orbit changed keeps Orbit's (and is
 * pushed); one both changed to different values keeps Orbit's, as the change made here. Fields the
 * service doesn't keep are never touched.
 * @param local Orbit's copy.
 * @param fieldTimes When each of Orbit's fields last changed, kept up to date.
 * @param remote The service's copy.
 * @param base The fields as both sides last had them.
 * @param fields The fields the service keeps.
 * @param now The current instant on this computer.
 * @returns Returns the merged to-do.
 */
export function mergeWithBase(
  local: Todo,
  fieldTimes: FieldTimes,
  remote: RemoteTodo,
  base: SyncBase,
  fields: ReadonlySet<TodoField>,
  now: string,
): MergedTodo {
  let todo: Todo = local;
  const times: Partial<Record<TodoField, string>> = { ...fieldTimes };
  let isChanged: boolean = false;
  for (const field of fields) {
    const before: string = JSON.stringify(base[field] ?? null);
    const next: Todo = withRemoteField(todo, field, remote);
    const remoteValue: string = JSON.stringify(todoFieldValue(next, field));
    const localValue: string = JSON.stringify(todoFieldValue(todo, field));
    const changedThere: boolean = remoteValue !== before;
    const changedHere: boolean = localValue !== before;
    if (changedThere && !changedHere && remoteValue !== localValue) {
      todo = next;
      times[field] = now;
      isChanged = true;
    }
  }
  return { todo: isChanged ? { ...todo, updatedAt: now } : todo, fieldTimes: times, isChanged };
}
