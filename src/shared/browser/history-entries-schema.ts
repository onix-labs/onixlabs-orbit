import * as z from 'zod';
import type { ZodType } from 'zod';

import type { HistoryEntry } from './history-entry';

/**
 * Checks a list of {@link HistoryEntry} values.
 */
export const historyEntriesSchema: ZodType<ReadonlyArray<HistoryEntry>> = z.array(
  z.strictObject({
    id: z.number().int(),
    url: z.string(),
    title: z.string(),
    visitedAt: z.number(),
  }),
);
