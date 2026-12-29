import * as z from 'zod';
import type { ZodType } from 'zod';

import type { ImportTodosRequest } from './import-todos-request';
import { TodoFileFormat } from './todo-file-format';

/**
 * Checks an {@link ImportTodosRequest}.
 */
export const importTodosRequestSchema: ZodType<ImportTodosRequest> = z.strictObject({
  format: z.enum(TodoFileFormat),
});
