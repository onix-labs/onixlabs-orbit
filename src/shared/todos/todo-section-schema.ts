import * as z from 'zod';
import type { ZodType } from 'zod';

import { todoListIdSchema } from './todo-list-id-schema';
import type { TodoSection } from './todo-section';
import { todoSectionIdSchema } from './todo-section-id-schema';

/**
 * Checks a {@link TodoSection}.
 */
export const todoSectionSchema: ZodType<TodoSection> = z.strictObject({
  id: todoSectionIdSchema,
  listId: todoListIdSchema,
  name: z.string().min(1).max(200),
  order: z.number(),
  isFolded: z.boolean(),
  createdAt: z.iso.datetime({ offset: true }),
  updatedAt: z.iso.datetime({ offset: true }),
});
