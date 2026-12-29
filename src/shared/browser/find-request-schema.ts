import * as z from 'zod';
import type { ZodType } from 'zod';

import type { FindRequest } from './find-request';
import { tabIdSchema } from './tab-id-schema';

/**
 * Checks a {@link FindRequest}.
 */
export const findRequestSchema: ZodType<FindRequest> = z.strictObject({
  tabId: tabIdSchema,
  text: z.string().min(1).max(1000),
  forward: z.boolean(),
  findNext: z.boolean(),
});
