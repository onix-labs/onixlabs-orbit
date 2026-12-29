import * as z from 'zod';
import type { ZodType } from 'zod';

import { todoAccountIdSchema } from './todo-account-id-schema';
import type { TodoListLink } from './todo-list-link';
import { TodoSyncService } from './todo-sync-service';

/**
 * Checks a {@link TodoListLink}.
 */
export const todoListLinkSchema: ZodType<TodoListLink> = z.strictObject({
  service: z.enum(TodoSyncService),
  accountId: todoAccountIdSchema.optional(),
  remoteListId: z.string().min(1).max(2048),
  remoteListName: z.string().max(1000),
  linkedAt: z.iso.datetime({ offset: true }),
  lastSyncedAt: z.iso.datetime({ offset: true }).optional(),
  lastError: z.string().max(2000).optional(),
  waiting: z.int().min(0).optional(),
});
