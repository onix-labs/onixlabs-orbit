import * as z from 'zod';
import type { ZodType } from 'zod';

import type { ImportRemoteListRequest } from './import-remote-list-request';
import { todoAccountIdSchema } from './todo-account-id-schema';
import { TodoSyncService } from './todo-sync-service';

/**
 * Checks an {@link ImportRemoteListRequest}.
 */
export const importRemoteListRequestSchema: ZodType<ImportRemoteListRequest> = z.strictObject({
  service: z.enum(TodoSyncService),
  accountId: todoAccountIdSchema.optional(),
  remoteListId: z.string().min(1).max(2048),
});
