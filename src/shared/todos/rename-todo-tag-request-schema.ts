import * as z from 'zod';
import type { ZodType } from 'zod';

import type { RenameTodoTagRequest } from './rename-todo-tag-request';
import { todoTagSchema } from './todo-tag-schema';

/**
 * Checks a {@link RenameTodoTagRequest}.
 */
export const renameTodoTagRequestSchema: ZodType<RenameTodoTagRequest> = z.strictObject({
  from: todoTagSchema,
  to: todoTagSchema,
});
