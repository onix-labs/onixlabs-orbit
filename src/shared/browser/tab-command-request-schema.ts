import * as z from 'zod';
import type { ZodType } from 'zod';

import { TabCommand } from './tab-command';
import type { TabCommandRequest } from './tab-command-request';
import { tabIdSchema } from './tab-id-schema';

/**
 * Checks a {@link TabCommandRequest}.
 */
export const tabCommandRequestSchema: ZodType<TabCommandRequest> = z.strictObject({
  tabId: tabIdSchema,
  command: z.enum(TabCommand),
});
