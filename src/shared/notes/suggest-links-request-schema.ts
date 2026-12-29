import * as z from 'zod';
import type { ZodType } from 'zod';

import { noteLimits } from './note-limits';
import type { SuggestLinksRequest } from './suggest-links-request';

/**
 * Checks a {@link SuggestLinksRequest}.
 */
export const suggestLinksRequestSchema: ZodType<SuggestLinksRequest> = z.strictObject({
  query: z.string().max(noteLimits.titleLength),
  limit: z.number().int().min(1).max(50).optional(),
});
