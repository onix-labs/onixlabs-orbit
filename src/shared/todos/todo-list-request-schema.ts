import { z, type ZodType } from 'zod';

import { todoListIdSchema } from './todo-list-id-schema';
import type { TodoListRequest } from './todo-list-request';

/**
 * Checks a {@link TodoListRequest}.
 */
export const todoListRequestSchema: ZodType<TodoListRequest> = z.strictObject({ listId: todoListIdSchema });
