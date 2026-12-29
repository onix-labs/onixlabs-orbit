import * as z from 'zod';
import type { ZodType } from 'zod';

import type { LinkTodoListRequest } from './link-todo-list-request';
import { todoAccountIdSchema } from './todo-account-id-schema';
import { todoListIdSchema } from './todo-list-id-schema';
import { TodoSyncService } from './todo-sync-service';

/**
 * Checks a {@link LinkTodoListRequest}.
 */
export const linkTodoListRequestSchema: ZodType<LinkTodoListRequest> = z.strictObject({
  listId: todoListIdSchema,
  service: z.enum(TodoSyncService),
  accountId: todoAccountIdSchema.optional(),
  remoteListId: z.string().min(1).max(2048).optional(),
});
