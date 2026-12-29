import * as z from 'zod';
import type { ZodType } from 'zod';

import type { GoogleEventsPageDto } from './google-events-page-dto';

/**
 * Checks a page of Google's `events.list`.
 */
export const googleEventsPageDtoSchema: ZodType<GoogleEventsPageDto> = z.object({
  items: z.array(z.unknown()).max(2500).nullish(),
  nextPageToken: z.string().max(4096).nullish(),
  nextSyncToken: z.string().max(4096).nullish(),
  timeZone: z.string().max(64).nullish(),
  defaultReminders: z
    .array(z.object({ method: z.string().max(16).nullish(), minutes: z.number().int().min(0).max(40_320) }))
    .max(10)
    .nullish(),
});
