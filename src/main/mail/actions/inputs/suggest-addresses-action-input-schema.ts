import * as z from 'zod';
import type { ZodType } from 'zod';

import type { SuggestAddressesActionInput } from './suggest-addresses-action-input';

/**
 * Checks a {@link SuggestAddressesActionInput}.
 */
export const suggestAddressesActionInputSchema: ZodType<SuggestAddressesActionInput> = z.strictObject({
  query: z.string().max(320).describe('The start of a name or address.'),
  limit: z.int().min(1).max(20).default(8),
});
