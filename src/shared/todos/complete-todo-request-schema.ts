import * as z from 'zod';
import type { ZodType } from 'zod';

import type { CompleteTodoRequest } from './complete-todo-request';
import { todoIdSchema } from './todo-id-schema';

/**
 * Checks a {@link CompleteTodoRequest}.
 */
export const completeTodoRequestSchema: ZodType<CompleteTodoRequest> = z.strictObject({
  todoId: todoIdSchema,
  isCompleted: z.boolean(),
});
