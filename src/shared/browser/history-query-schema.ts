import * as z from 'zod';
import type { ZodType } from 'zod';

import type { HistoryQuery } from './history-query';

/**
 * Checks a {@link HistoryQuery}.
 */
export const historyQuerySchema: ZodType<HistoryQuery> = z.strictObject({
  text: z.string().max(500),
  limit: z.number().int().min(1).max(500),
  before: z.number().optional(),
});
