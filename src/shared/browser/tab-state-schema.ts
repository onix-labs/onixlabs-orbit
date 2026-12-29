import * as z from 'zod';
import type { ZodType } from 'zod';

import { InternalPage } from './internal-page';
import { pageErrorSchema } from './page-error-schema';
import { tabIdSchema } from './tab-id-schema';
import type { TabState } from './tab-state';

/**
 * Checks a {@link TabState}.
 */
export const tabStateSchema: ZodType<TabState> = z.object({
  id: tabIdSchema,
  url: z.string(),
  title: z.string(),
  faviconUrl: z.union([z.string(), z.undefined()]),
  isLoading: z.boolean(),
  canGoBack: z.boolean(),
  canGoForward: z.boolean(),
  isPinned: z.boolean(),
  isAudible: z.boolean(),
  isMuted: z.boolean(),
  zoomFactor: z.number().min(0.1).max(10),
  blockedCount: z.number().int().min(0),
  isReaderable: z.boolean().optional(),
  internalPage: z.union([z.enum(InternalPage), z.undefined()]),
  error: z.union([pageErrorSchema, z.undefined()]),
});
