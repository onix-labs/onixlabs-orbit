import * as z from 'zod';
import type { ZodType } from 'zod';

import type { CalendarAnswer } from './calendar-answer';

/**
 * Checks the answer of `calendar.respond-to-invitation` before mail relies on it.
 */
export const calendarAnswerSchema: ZodType<CalendarAnswer> = z.object({
  replyIcs: z.string().max(2_000_000).optional(),
  replyTo: z.string().max(320).optional(),
});
