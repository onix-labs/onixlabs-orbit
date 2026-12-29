import * as z from 'zod';
import type { ZodType } from 'zod';

import { accountIdSchema } from '../accounts/account-id-schema';
import { hasSearchTerms } from './has-search-terms';
import { mailFolderRefSchema } from './mail-folder-ref-schema';
import { mailSearchFiltersSchema } from './mail-search-filters-schema';
import type { SearchMailRequest } from './search-mail-request';

/**
 * Checks a {@link SearchMailRequest}.
 */
export const searchMailRequestSchema: ZodType<SearchMailRequest> = z
  .strictObject({
    query: z.string().trim().max(256),
    accountId: accountIdSchema.optional(),
    limit: z.int().min(1).max(500),
    folder: mailFolderRefSchema.optional(),
    filters: mailSearchFiltersSchema.optional(),
  })
  .refine(hasSearchTerms, 'A search has words or a filter.');
