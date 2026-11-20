import { z, type ZodType } from 'zod';

import type { CalendarPerson } from './calendar-person';

/**
 * Checks a {@link CalendarPerson}.
 */
export const calendarPersonSchema: ZodType<CalendarPerson> = z.strictObject({
  email: z.string().max(320),
  name: z.string().max(200),
});
