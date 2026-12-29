import * as z from 'zod';
import type { ZodType } from 'zod';

import type { ExportTodosResult } from './export-todos-result';

/**
 * Checks an {@link ExportTodosResult}.
 */
export const exportTodosResultSchema: ZodType<ExportTodosResult> = z.strictObject({
  isSaved: z.boolean(),
  fileName: z.string().optional(),
});
