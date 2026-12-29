import * as z from 'zod';
import type { ZodType } from 'zod';

import type { NewTabRequest } from './new-tab-request';

/**
 * Checks a {@link NewTabRequest}.
 */
export const newTabRequestSchema: ZodType<NewTabRequest> = z.strictObject({
  input: z.string().trim().min(1).max(8192).optional(),
});
