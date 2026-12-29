import { calendarIdSchema } from '@shared/calendar/models/calendar-id-schema';
import * as z from 'zod';
import type { ZodType } from 'zod';

import type { ListEventsInput } from './list-events-input';

/**
 * Checks the input of `calendar.list-events`.
 */
export const listEventsInputSchema: ZodType<ListEventsInput> = z.strictObject({
  start: z.iso.datetime({ offset: true }).describe('The start of the range (ISO 8601 with offset).'),
  end: z.iso.datetime({ offset: true }).describe('The end of the range, exclusive; at most a year after the start.'),
  calendarIds: z
    .array(calendarIdSchema)
    .max(100)
    .optional()
    .describe('Only these calendars; every visible one if omitted.'),
});
