import { z, type ZodType } from 'zod';

import type { CalendarId } from './calendar-id';
import { isCalendarId } from './is-calendar-id';

/**
 * Checks a {@link CalendarId}.
 */
export const calendarIdSchema: ZodType<CalendarId> = z.custom<CalendarId>(isCalendarId, {
  message: 'Not a calendar id.',
});
