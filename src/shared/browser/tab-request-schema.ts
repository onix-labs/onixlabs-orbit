import * as z from 'zod';
import type { ZodType } from 'zod';

import { tabIdSchema } from './tab-id-schema';
import type { TabRequest } from './tab-request';

/**
 * Checks a {@link TabRequest}.
 */
export const tabRequestSchema: ZodType<TabRequest> = z.strictObject({ tabId: tabIdSchema });
