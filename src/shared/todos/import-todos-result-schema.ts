import * as z from 'zod';
import type { ZodType } from 'zod';

import type { ImportTodosResult } from './import-todos-result';

/**
 * Checks an {@link ImportTodosResult}.
 */
export const importTodosResultSchema: ZodType<ImportTodosResult> = z.strictObject({
  isImported: z.boolean(),
  listCount: z.int().min(0),
  todoCount: z.int().min(0),
});
