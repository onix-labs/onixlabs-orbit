import { isTodoStepId } from '@shared/todos/is-todo-step-id';
import type { TodoStepId } from '@shared/todos/todo-step-id';
import * as z from 'zod';
import type { ZodType } from 'zod';

/**
 * Reads a step id in an action's input, as a plain string checked on the way in.
 */
export const todoStepIdTextSchema: ZodType<TodoStepId, string> = z
  .string()
  .transform((value: string, context: z.core.$RefinementCtx<string>): TodoStepId => {
    if (isTodoStepId(value)) {
      return value;
    }
    context.addIssue({ code: 'custom', message: 'Not a step id.' });
    return z.NEVER;
  });
