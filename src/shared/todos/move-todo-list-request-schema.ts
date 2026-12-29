import * as z from 'zod';
import type { ZodType } from 'zod';

import type { MoveTodoListRequest } from './move-todo-list-request';
import { todoAccountIdSchema } from './todo-account-id-schema';
import { todoListIdSchema } from './todo-list-id-schema';
import { TodoSyncService } from './todo-sync-service';

/**
 * Checks a {@link MoveTodoListRequest}.
 */
export const moveTodoListRequestSchema: ZodType<MoveTodoListRequest> = z.strictObject({
  listId: todoListIdSchema,
  service: z.enum(TodoSyncService),
  accountId: todoAccountIdSchema.optional(),
});
