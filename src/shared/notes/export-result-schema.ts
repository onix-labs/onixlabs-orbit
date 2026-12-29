import * as z from 'zod';
import type { ZodType } from 'zod';

import type { ExportResult } from './export-result';

/**
 * Checks an {@link ExportResult}.
 */
export const exportResultSchema: ZodType<ExportResult> = z.object({
  path: z.string(),
  notes: z.number().int().nonnegative(),
  attachments: z.number().int().nonnegative(),
});
