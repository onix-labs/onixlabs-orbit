import * as z from 'zod';
import type { ZodType } from 'zod';

import { CalendarColor } from '../models/calendar-color';
import type { CreateCalendarRequest } from './create-calendar-request';

/**
 * Checks a {@link CreateCalendarRequest}.
 */
export const createCalendarRequestSchema: ZodType<CreateCalendarRequest> = z.strictObject({
  name: z.string().trim().min(1).max(200),
  color: z.enum(CalendarColor),
});
