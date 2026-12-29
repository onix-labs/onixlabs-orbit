import * as z from 'zod';
import type { ZodType } from 'zod';

import type { GoogleListPageDto } from './google-list-page-dto';

/**
 * Checks a page of a Google list.
 */
export const googleListPageDtoSchema: ZodType<GoogleListPageDto> = z.object({
  items: z.array(z.unknown()).max(2500).nullish(),
  nextPageToken: z.string().max(4096).nullish(),
});
