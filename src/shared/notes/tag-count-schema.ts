import * as z from 'zod';
import type { ZodType } from 'zod';

import type { TagCount } from './tag-count';

/**
 * Checks a {@link TagCount}.
 */
export const tagCountSchema: ZodType<TagCount> = z.object({
  name: z.string(),
  count: z.number().int().nonnegative(),
});
