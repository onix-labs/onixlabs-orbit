import { z, type ZodType } from 'zod';

import type { CalendarEventId } from './calendar-event-id';
import { isCalendarEventId } from './is-calendar-event-id';

/**
 * Checks a {@link CalendarEventId}.
 */
export const calendarEventIdSchema: ZodType<CalendarEventId> = z.custom<CalendarEventId>(isCalendarEventId, {
  message: 'Not an event id.',
});
