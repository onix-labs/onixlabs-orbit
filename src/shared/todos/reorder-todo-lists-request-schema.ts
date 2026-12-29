import * as z from 'zod';
import type { ZodType } from 'zod';

import type { ReorderTodoListsRequest } from './reorder-todo-lists-request';
import { todoListIdSchema } from './todo-list-id-schema';

/**
 * Checks a {@link ReorderTodoListsRequest}.
 */
export const reorderTodoListsRequestSchema: ZodType<ReorderTodoListsRequest> = z.strictObject({
  listIds: z.array(todoListIdSchema).max(1000),
});
