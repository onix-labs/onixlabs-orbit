import * as z from 'zod';
import type { ZodType } from 'zod';

import type { NavigateRequest } from './navigate-request';
import { tabIdSchema } from './tab-id-schema';

/**
 * Checks a {@link NavigateRequest}.
 */
export const navigateRequestSchema: ZodType<NavigateRequest> = z.strictObject({
  tabId: tabIdSchema,
  input: z.string().trim().min(1).max(8192),
});
