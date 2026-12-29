import * as z from 'zod';
import type { ZodType } from 'zod';

import type { CopyTextRequest } from './copy-text-request';

/**
 * Checks a {@link CopyTextRequest}.
 */
export const copyTextRequestSchema: ZodType<CopyTextRequest> = z.strictObject({
  text: z.string().max(1_000_000),
});
