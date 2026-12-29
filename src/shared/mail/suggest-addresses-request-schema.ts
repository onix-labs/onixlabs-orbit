import * as z from 'zod';
import type { ZodType } from 'zod';

import type { SuggestAddressesRequest } from './suggest-addresses-request';

/**
 * Checks a {@link SuggestAddressesRequest}.
 */
export const suggestAddressesRequestSchema: ZodType<SuggestAddressesRequest> = z.strictObject({
  query: z.string().max(320),
  limit: z.number().int().min(1).max(20),
});
