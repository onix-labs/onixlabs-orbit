import * as z from 'zod';
import type { ZodType } from 'zod';

import type { CompleteTodoResult } from './complete-todo-result';
import { todoSchema } from './todo-schema';

/**
 * Checks a {@link CompleteTodoResult}.
 */
export const completeTodoResultSchema: ZodType<CompleteTodoResult> = z.strictObject({
  todo: todoSchema,
  next: todoSchema.optional(),
});
