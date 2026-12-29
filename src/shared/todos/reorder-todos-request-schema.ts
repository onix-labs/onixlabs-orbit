import * as z from 'zod';
import type { ZodType } from 'zod';

import type { ReorderTodosRequest } from './reorder-todos-request';
import { todoIdSchema } from './todo-id-schema';

/**
 * Checks a {@link ReorderTodosRequest}.
 */
export const reorderTodosRequestSchema: ZodType<ReorderTodosRequest> = z.strictObject({
  todoIds: z.array(todoIdSchema).max(10_000),
});
