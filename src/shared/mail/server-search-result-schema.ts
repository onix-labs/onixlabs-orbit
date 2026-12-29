import * as z from 'zod';
import type { ZodType } from 'zod';

import { mailMessageSummarySchema } from './mail-message-summary-schema';
import type { ServerSearchResult } from './server-search-result';

/**
 * Checks a {@link ServerSearchResult}.
 */
export const serverSearchResultSchema: ZodType<ServerSearchResult> = z.strictObject({
  messages: z.array(mailMessageSummarySchema).max(1000),
  isPartial: z.boolean(),
});
