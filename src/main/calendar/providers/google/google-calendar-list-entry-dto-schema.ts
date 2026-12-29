import * as z from 'zod';
import type { ZodType } from 'zod';

import type { GoogleCalendarListEntryDto } from './google-calendar-list-entry-dto';

/**
 * Checks a Google `CalendarListEntry`.
 */
export const googleCalendarListEntryDtoSchema: ZodType<GoogleCalendarListEntryDto> = z.object({
  id: z.string().min(1).max(1024),
  summary: z.string().max(1024).nullish(),
  summaryOverride: z.string().max(1024).nullish(),
  backgroundColor: z.string().max(16).nullish(),
  accessRole: z.string().max(32).nullish(),
  primary: z.boolean().nullish(),
  deleted: z.boolean().nullish(),
});
