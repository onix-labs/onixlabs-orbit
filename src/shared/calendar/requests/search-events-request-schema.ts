import * as z from 'zod';
import type { ZodType } from 'zod';

import type { SearchEventsRequest } from './search-events-request';

/**
 * Checks a {@link SearchEventsRequest}.
 */
export const searchEventsRequestSchema: ZodType<SearchEventsRequest> = z.strictObject({
  text: z.string().max(500),
});
