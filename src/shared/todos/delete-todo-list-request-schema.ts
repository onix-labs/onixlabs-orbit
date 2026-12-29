import * as z from 'zod';
import type { ZodType } from 'zod';

import type { DeleteTodoListRequest } from './delete-todo-list-request';
import { todoListIdSchema } from './todo-list-id-schema';

/**
 * Checks a {@link DeleteTodoListRequest}.
 */
export const deleteTodoListRequestSchema: ZodType<DeleteTodoListRequest> = z.strictObject({
  listId: todoListIdSchema,
  alsoAtService: z.boolean().optional(),
});
