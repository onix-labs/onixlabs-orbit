import * as z from 'zod';
import type { ZodType } from 'zod';

import type { ImportResult } from './import-result';

/**
 * Checks an {@link ImportResult}.
 */
export const importResultSchema: ZodType<ImportResult> = z.object({
  notebooks: z.number().int().nonnegative(),
  notes: z.number().int().nonnegative(),
  attachments: z.number().int().nonnegative(),
  skipped: z.array(z.string()),
});
