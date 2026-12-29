import * as z from 'zod';
import type { ZodType } from 'zod';

import type { CalDavResourceDto } from './caldav-resource-dto';

/**
 * Checks a {@link CalDavResourceDto} pulled out of a server's XML.
 */
export const calDavResourceDtoSchema: ZodType<CalDavResourceDto> = z.object({
  href: z.string().min(1).max(4096),
  status: z.int(),
  etag: z.string().max(512).optional(),
  displayName: z.string().max(500).optional(),
  isCalendar: z.boolean(),
  supportsEvents: z.boolean(),
  canWrite: z.boolean(),
  color: z.string().max(32).optional(),
  ctag: z.string().max(512).optional(),
  syncToken: z.string().max(2048).optional(),
  calendarData: z.string().max(5_000_000).optional(),
  principalHref: z.string().max(4096).optional(),
  calendarHomeHref: z.string().max(4096).optional(),
});
