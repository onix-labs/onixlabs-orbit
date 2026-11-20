import { z, type ZodType } from 'zod';

import type { ExportTodosRequest } from './export-todos-request';
import { TodoFileFormat } from './todo-file-format';
import { todoListIdSchema } from './todo-list-id-schema';

/**
 * Checks an {@link ExportTodosRequest}.
 */
export const exportTodosRequestSchema: ZodType<ExportTodosRequest> = z.strictObject({
  format: z.enum(TodoFileFormat),
  listId: todoListIdSchema.optional(),
});
