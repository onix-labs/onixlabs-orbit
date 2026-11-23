import type { Todo } from '@shared/todos/todo';

import type { TodoField } from '../todo-field';
import type { SyncBase } from './sync-base';
import { todoFieldValue } from './todo-field-value';

/**
 * The {@link SyncBase} of a to-do both sides now agree on.
 * @param todo The to-do.
 * @param fields The fields the service keeps.
 * @returns Returns the base.
 */
export function syncBaseOf(todo: Todo, fields: ReadonlySet<TodoField>): SyncBase {
  return Object.fromEntries(
    [...fields].map((field: TodoField): [string, unknown] => [field, todoFieldValue(todo, field)]),
  );
}
