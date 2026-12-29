import * as z from 'zod';
import type { ZodType } from 'zod';

import { todoIdSchema } from './todo-id-schema';
import type { TodoRequest } from './todo-request';

/**
 * Checks a {@link TodoRequest}.
 */
export const todoRequestSchema: ZodType<TodoRequest> = z.strictObject({ todoId: todoIdSchema });
