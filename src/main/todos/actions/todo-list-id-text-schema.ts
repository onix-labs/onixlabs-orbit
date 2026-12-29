import { isTodoListId } from '@shared/todos/is-todo-list-id';
import type { TodoListId } from '@shared/todos/todo-list-id';
import * as z from 'zod';
import type { ZodType } from 'zod';

/**
 * Reads a list id in an action's input, as a plain string checked on the way in (see
 * `todoIdTextSchema`).
 */
export const todoListIdTextSchema: ZodType<TodoListId, string> = z
  .string()
  .describe('A list id, as todos.list-lists returns it (list-…).')
  .transform((value: string, context: z.core.$RefinementCtx<string>): TodoListId => {
    if (isTodoListId(value)) {
      return value;
    }
    context.addIssue({ code: 'custom', message: 'Not a to-do list id.' });
    return z.NEVER;
  });
