import * as z from 'zod';
import type { ZodType } from 'zod';

import type { UpdateBookmarkRequest } from './update-bookmark-request';
import { webAddressSchema } from './web-address-schema';

/**
 * Checks an {@link UpdateBookmarkRequest}.
 */
export const updateBookmarkRequestSchema: ZodType<UpdateBookmarkRequest> = z.strictObject({
  id: z.string().min(1).max(100),
  title: z.string().max(2000),
  url: webAddressSchema.optional(),
});
