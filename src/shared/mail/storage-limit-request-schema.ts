import * as z from 'zod';
import type { ZodType } from 'zod';

import type { StorageLimitRequest } from './storage-limit-request';

/**
 * Checks a {@link StorageLimitRequest}: between 50 megabytes and 50 gigabytes.
 */
export const storageLimitRequestSchema: ZodType<StorageLimitRequest> = z.strictObject({
  limitMegabytes: z.int().min(50).max(50_000),
});
