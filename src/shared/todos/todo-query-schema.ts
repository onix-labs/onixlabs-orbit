import * as z from 'zod';
import type { ZodType } from 'zod';

import { SmartListKind } from './smart-list-kind';
import { todoListIdSchema } from './todo-list-id-schema';
import type { TodoQuery } from './todo-query';
import { todoTagSchema } from './todo-tag-schema';

/**
 * Checks a {@link TodoQuery}.
 */
export const todoQuerySchema: ZodType<TodoQuery> = z.strictObject({
  listId: todoListIdSchema.optional(),
  smartList: z.enum(SmartListKind).optional(),
  search: z.string().max(200).optional(),
  tag: todoTagSchema.optional(),
});
