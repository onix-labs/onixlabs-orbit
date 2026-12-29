import * as z from 'zod';
import type { ZodType } from 'zod';

import type { FindResult } from './find-result';
import { tabIdSchema } from './tab-id-schema';

/**
 * Checks a {@link FindResult}.
 */
export const findResultSchema: ZodType<FindResult> = z.strictObject({
  tabId: tabIdSchema,
  activeMatch: z.number().int().min(0),
  matches: z.number().int().min(0),
});
