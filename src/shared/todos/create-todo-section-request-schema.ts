import * as z from 'zod';
import type { ZodType } from 'zod';

import type { CreateTodoSectionRequest } from './create-todo-section-request';
import { todoListIdSchema } from './todo-list-id-schema';

/**
 * Checks a {@link CreateTodoSectionRequest}.
 */
export const createTodoSectionRequestSchema: ZodType<CreateTodoSectionRequest> = z.strictObject({
  listId: todoListIdSchema,
  name: z.string().trim().min(1).max(200),
});
