import { z, type ZodType } from 'zod';

import { accountIdSchema } from '../accounts/account-id-schema';
import type { SearchMailRequest } from './search-mail-request';

/**
 * Checks a {@link SearchMailRequest}.
 */
export const searchMailRequestSchema: ZodType<SearchMailRequest> = z.strictObject({
  query: z.string().trim().min(1).max(256),
  accountId: accountIdSchema.optional(),
  limit: z.int().min(1).max(200),
});
