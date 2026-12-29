import * as z from 'zod';
import type { ZodType } from 'zod';

import type { ReadTextRequest } from './read-text-request';

/**
 * Checks a {@link ReadTextRequest}.
 */
export const readTextRequestSchema: ZodType<ReadTextRequest> = z.strictObject({
  token: z.string().min(16).max(64),
  maxLength: z.number().int().min(1).max(200_000),
});
