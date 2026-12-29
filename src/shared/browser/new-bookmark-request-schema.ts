import * as z from 'zod';
import type { ZodType } from 'zod';

import { webAddressSchema } from './web-address-schema';
import type { NewBookmarkRequest } from './new-bookmark-request';

/**
 * Checks a {@link NewBookmarkRequest}.
 */
export const newBookmarkRequestSchema: ZodType<NewBookmarkRequest> = z.strictObject({
  parentId: z.string().min(1).max(100).optional(),
  title: z.string().max(2000),
  url: webAddressSchema,
});
