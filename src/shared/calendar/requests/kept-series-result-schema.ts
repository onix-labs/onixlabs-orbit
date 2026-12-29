import * as z from 'zod';
import type { ZodType } from 'zod';

import type { KeptSeriesResult } from './kept-series-result';

/**
 * Checks a {@link KeptSeriesResult}.
 */
export const keptSeriesResultSchema: ZodType<KeptSeriesResult> = z.strictObject({
  keptId: z.string().min(1).max(200).optional(),
});
