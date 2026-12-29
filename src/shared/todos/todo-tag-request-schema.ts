import * as z from 'zod';
import type { ZodType } from 'zod';

import type { TodoTagRequest } from './todo-tag-request';
import { todoTagSchema } from './todo-tag-schema';

/**
 * Checks a {@link TodoTagRequest}.
 */
export const todoTagRequestSchema: ZodType<TodoTagRequest> = z.strictObject({ tag: todoTagSchema });
