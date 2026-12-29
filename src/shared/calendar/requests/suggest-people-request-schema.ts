import * as z from 'zod';
import type { ZodType } from 'zod';

import type { SuggestPeopleRequest } from './suggest-people-request';

/**
 * Checks a {@link SuggestPeopleRequest}.
 */
export const suggestPeopleRequestSchema: ZodType<SuggestPeopleRequest> = z.strictObject({
  query: z.string().max(320),
});
