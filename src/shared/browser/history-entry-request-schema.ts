import * as z from 'zod';
import type { ZodType } from 'zod';

import type { HistoryEntryRequest } from './history-entry-request';

/**
 * Checks a {@link HistoryEntryRequest}.
 */
export const historyEntryRequestSchema: ZodType<HistoryEntryRequest> = z.strictObject({ id: z.number().int() });
