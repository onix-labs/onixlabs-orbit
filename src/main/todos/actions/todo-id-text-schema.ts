import { isTodoId } from '@shared/todos/is-todo-id';
import type { TodoId } from '@shared/todos/todo-id';
import * as z from 'zod';
import type { ZodType } from 'zod';

/**
 * Reads a to-do id in an action's input. Actions describe their input to AI models as JSON
 * Schema, which can't say "branded string", so this is a plain string checked on the way in.
 */
export const todoIdTextSchema: ZodType<TodoId, string> = z
  .string()
  .describe('A to-do id, as todos.list-todos returns it (todo-…).')
  .transform((value: string, context: z.core.$RefinementCtx<string>): TodoId => {
    if (isTodoId(value)) {
      return value;
    }
    context.addIssue({ code: 'custom', message: 'Not a to-do id.' });
    return z.NEVER;
  });
