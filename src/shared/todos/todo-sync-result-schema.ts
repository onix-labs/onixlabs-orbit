import * as z from 'zod';
import type { ZodType } from 'zod';

import { todoListIdSchema } from './todo-list-id-schema';
import type { TodoSyncResult } from './todo-sync-result';

/**
 * Checks a {@link TodoSyncResult}.
 */
export const todoSyncResultSchema: ZodType<TodoSyncResult> = z.strictObject({
  listId: todoListIdSchema,
  pulled: z.int().min(0),
  pushed: z.int().min(0),
  deleted: z.int().min(0),
  syncedAt: z.iso.datetime({ offset: true }),
});
