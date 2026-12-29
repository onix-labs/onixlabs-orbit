import * as z from 'zod';
import type { ZodType } from 'zod';

import type { ExportResult } from './export-result';

/**
 * Checks an {@link ExportResult}.
 */
export const exportResultSchema: ZodType<ExportResult> = z.strictObject({
  fileName: z.string().max(255),
  text: z.string().max(50_000_000),
});
