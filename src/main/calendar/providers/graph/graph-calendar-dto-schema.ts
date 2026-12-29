import * as z from 'zod';
import type { ZodType } from 'zod';

import type { GraphCalendarDto } from './graph-calendar-dto';

/**
 * Checks a Graph `calendar` at the boundary.
 */
export const graphCalendarDtoSchema: ZodType<GraphCalendarDto> = z.object({
  id: z.string().min(1).max(1024),
  name: z.string().nullish(),
  hexColor: z.string().nullish(),
  color: z.string().nullish(),
  canEdit: z.boolean().nullish(),
  isDefaultCalendar: z.boolean().nullish(),
});
