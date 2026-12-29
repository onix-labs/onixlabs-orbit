import * as z from 'zod';
import type { ZodType } from 'zod';

import type { BrowserState } from './browser-state';
import { tabIdSchema } from './tab-id-schema';
import { tabStateSchema } from './tab-state-schema';
import { windowLockSchema } from './window-lock-schema';

/**
 * Checks a {@link BrowserState}.
 */
export const browserStateSchema: ZodType<BrowserState> = z.object({
  tabs: z.array(tabStateSchema),
  activeTabId: z.union([tabIdSchema, z.undefined()]),
  isPrivate: z.boolean(),
  lock: windowLockSchema,
  canReopenClosedTab: z.boolean(),
});
