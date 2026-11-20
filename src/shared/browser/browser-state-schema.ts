import { z, type ZodType } from 'zod';

import type { BrowserState } from './browser-state';
import { tabIdSchema } from './tab-id-schema';

/**
 * Checks a {@link BrowserState}.
 */
export const browserStateSchema: ZodType<BrowserState> = z.object({
  tabs: z.array(
    z.object({
      id: tabIdSchema,
      url: z.string(),
      title: z.string(),
      faviconUrl: z.union([z.string(), z.undefined()]),
      isLoading: z.boolean(),
      canGoBack: z.boolean(),
      canGoForward: z.boolean(),
    }),
  ),
  activeTabId: z.union([tabIdSchema, z.undefined()]),
});
