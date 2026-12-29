import * as z from 'zod';
import type { ZodType } from 'zod';

import type { CalendarEventId } from './calendar-event-id';
import { isCalendarEventId } from './is-calendar-event-id';

/**
 * Checks a {@link CalendarEventId}. The pattern comes first so the id can be described in the JSON Schema
 * agents see; the brand is applied after it.
 */
export const calendarEventIdSchema: ZodType<CalendarEventId> = z
  .string()
  .regex(/^event-[a-z0-9-]{1,80}$/)
  .pipe(z.custom<CalendarEventId>(isCalendarEventId, { message: 'Not an event id.' }));
