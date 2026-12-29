import * as z from 'zod';
import type { ZodType } from 'zod';

import type { AppleWriteOutput } from './apple-write-output';

/**
 * Checks what the write and remove scripts printed.
 */
export const appleWriteOutputSchema: ZodType<AppleWriteOutput> = z.strictObject({
  missing: z.boolean(),
  id: z.string().min(1).max(2048),
});
