import * as z from 'zod';
import type { ZodType } from 'zod';

import { isTodoListId } from './is-todo-list-id';
import type { TodoListId } from './todo-list-id';

/**
 * Checks a {@link TodoListId}.
 */
export const todoListIdSchema: ZodType<TodoListId> = z.custom<TodoListId>(isTodoListId, {
  message: 'Not a to-do list id.',
});
