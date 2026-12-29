import * as z from 'zod';
import type { ZodType } from 'zod';

import type { CalendarTodoDue } from './calendar-todo-due';

/**
 * Checks a {@link CalendarTodoDue}.
 */
export const calendarTodoDueSchema: ZodType<CalendarTodoDue> = z.strictObject({
  date: z.iso.date(),
  time: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
    .optional(),
  timeZone: z.string().min(1).max(64).optional(),
});
