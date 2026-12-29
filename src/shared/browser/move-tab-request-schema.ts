import * as z from 'zod';
import type { ZodType } from 'zod';

import type { MoveTabRequest } from './move-tab-request';
import { tabIdSchema } from './tab-id-schema';

/**
 * Checks a {@link MoveTabRequest}.
 */
export const moveTabRequestSchema: ZodType<MoveTabRequest> = z.strictObject({
  tabId: tabIdSchema,
  index: z.number().int().min(0).max(10_000),
});
