import * as z from 'zod';
import type { ZodType } from 'zod';

import type { CalendarAttendee } from './calendar-attendee';
import { ResponseStatus } from './response-status';

/**
 * Checks a {@link CalendarAttendee}.
 */
export const calendarAttendeeSchema: ZodType<CalendarAttendee> = z.strictObject({
  email: z.string().max(320),
  name: z.string().max(200),
  response: z.enum(ResponseStatus),
  isOptional: z.boolean(),
});
