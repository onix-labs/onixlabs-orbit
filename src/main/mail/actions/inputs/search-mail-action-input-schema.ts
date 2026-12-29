import * as z from 'zod';
import type { ZodType } from 'zod';

import { actionAccountIdSchema } from './action-account-id-schema';
import type { SearchMailActionInput } from './search-mail-action-input';

/**
 * Checks a {@link SearchMailActionInput}.
 */
export const searchMailActionInputSchema: ZodType<SearchMailActionInput> = z.strictObject({
  query: z.string().trim().min(1).max(256).describe('Words to find in subjects, senders and message text.'),
  accountId: actionAccountIdSchema.optional(),
  limit: z.int().min(1).max(50).default(20),
});
