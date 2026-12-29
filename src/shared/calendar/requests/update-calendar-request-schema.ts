import * as z from 'zod';
import type { ZodType } from 'zod';

import { CalendarColor } from '../models/calendar-color';
import { calendarIdSchema } from '../models/calendar-id-schema';
import type { UpdateCalendarRequest } from './update-calendar-request';

/**
 * Checks an {@link UpdateCalendarRequest}.
 */
export const updateCalendarRequestSchema: ZodType<UpdateCalendarRequest> = z.strictObject({
  calendarId: calendarIdSchema,
  name: z.string().trim().min(1).max(200).optional(),
  color: z.enum(CalendarColor).optional(),
  isVisible: z.boolean().optional(),
});
