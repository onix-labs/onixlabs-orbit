import * as z from 'zod';
import type { ZodType } from 'zod';

import type { MoveBookmarkRequest } from './move-bookmark-request';

/**
 * Checks a {@link MoveBookmarkRequest}.
 */
export const moveBookmarkRequestSchema: ZodType<MoveBookmarkRequest> = z.strictObject({
  id: z.string().min(1).max(100),
  parentId: z.string().min(1).max(100),
  index: z.number().int().min(0).max(100_000),
});
