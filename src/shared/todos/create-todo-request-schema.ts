import { z, type ZodType } from 'zod';

import type { CreateTodoRequest } from './create-todo-request';
import { todoDraftSchema } from './todo-draft-schema';
import { todoListIdSchema } from './todo-list-id-schema';

/**
 * Checks a {@link CreateTodoRequest}.
 */
export const createTodoRequestSchema: ZodType<CreateTodoRequest> = z.strictObject({
  listId: todoListIdSchema,
  todo: todoDraftSchema,
});
