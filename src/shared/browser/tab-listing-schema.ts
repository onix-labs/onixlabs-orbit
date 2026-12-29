import * as z from 'zod';
import type { ZodType } from 'zod';

import { tabIdSchema } from './tab-id-schema';
import type { TabListing } from './tab-listing';

/**
 * Checks a {@link TabListing}.
 */
export const tabListingSchema: ZodType<TabListing> = z.strictObject({
  windowId: z.number().int(),
  tabId: tabIdSchema,
  title: z.string(),
  url: z.string(),
  faviconUrl: z.union([z.string(), z.undefined()]),
  isThisWindow: z.boolean(),
});
