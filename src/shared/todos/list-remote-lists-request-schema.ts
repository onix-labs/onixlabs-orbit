import * as z from 'zod';
import type { ZodType } from 'zod';

import type { ListRemoteListsRequest } from './list-remote-lists-request';
import { todoAccountIdSchema } from './todo-account-id-schema';
import { TodoSyncService } from './todo-sync-service';

/**
 * Checks a {@link ListRemoteListsRequest}.
 */
export const listRemoteListsRequestSchema: ZodType<ListRemoteListsRequest> = z.strictObject({
  service: z.enum(TodoSyncService),
  accountId: todoAccountIdSchema.optional(),
});
