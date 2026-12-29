import * as z from 'zod';
import type { ZodType } from 'zod';

import { todoChangesSchema } from './todo-changes-schema';
import { todoIdSchema } from './todo-id-schema';
import type { UpdateTodoRequest } from './update-todo-request';

/**
 * Checks an {@link UpdateTodoRequest}.
 */
export const updateTodoRequestSchema: ZodType<UpdateTodoRequest> = z.strictObject({
  todoId: todoIdSchema,
  changes: todoChangesSchema,
});
