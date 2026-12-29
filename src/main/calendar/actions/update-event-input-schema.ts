import { calendarEventIdSchema } from '@shared/calendar/models/calendar-event-id-schema';
import * as z from 'zod';
import type { ZodType } from 'zod';

import { actionTimeSchema } from './action-time-schema';
import type { UpdateEventInput } from './update-event-input';

/**
 * Checks the input of `calendar.update-event`.
 */
export const updateEventInputSchema: ZodType<UpdateEventInput> = z.strictObject({
  eventId: calendarEventIdSchema,
  occurrenceStart: actionTimeSchema
    .optional()
    .describe('For a repeating event: the occurrence to change (from list-events); the whole series if omitted.'),
  title: z.string().trim().min(1).max(500).optional(),
  start: actionTimeSchema.optional(),
  end: actionTimeSchema.optional(),
  location: z.string().max(500).optional(),
  notes: z.string().max(20_000).optional(),
  reminderMinutes: z.int().min(0).max(40_320).optional(),
});
