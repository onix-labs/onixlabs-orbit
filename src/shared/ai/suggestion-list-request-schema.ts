import * as z from 'zod';
import type { ZodType } from 'zod';

import type { SuggestionListRequest } from './suggestion-list-request';

/**
 * Checks a {@link SuggestionListRequest}.
 */
export const suggestionListRequestSchema: ZodType<SuggestionListRequest> = z.strictObject({
  includeClosed: z.boolean(),
});
