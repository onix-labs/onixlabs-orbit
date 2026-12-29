import * as z from 'zod';
import type { ZodType } from 'zod';

import type { ImportResult } from './import-result';

/**
 * Checks an {@link ImportResult}.
 */
export const importResultSchema: ZodType<ImportResult> = z.strictObject({
  added: z.int().min(0),
  updated: z.int().min(0),
  skipped: z.int().min(0),
});
