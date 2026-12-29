import * as z from 'zod';
import type { ZodType } from 'zod';

import type { GmailFilterListDto } from './gmail-filter-list-dto';
import { gmailFilterSchema } from './gmail-filter-schema';

/**
 * Checks a {@link GmailFilterListDto}.
 */
export const gmailFilterListSchema: ZodType<GmailFilterListDto> = z.object({
  filter: z.array(gmailFilterSchema).max(1000).optional(),
});
