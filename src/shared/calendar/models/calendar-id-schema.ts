import * as z from 'zod';
import type { ZodType } from 'zod';

import type { CalendarId } from './calendar-id';
import { isCalendarId } from './is-calendar-id';

/**
 * Checks a {@link CalendarId}. The pattern comes first so the id can be described in the JSON Schema
 * agents see; the brand is applied after it.
 */
export const calendarIdSchema: ZodType<CalendarId> = z
  .string()
  .regex(/^calendar-[a-z0-9-]{1,80}$/)
  .pipe(z.custom<CalendarId>(isCalendarId, { message: 'Not a calendar id.' }));
