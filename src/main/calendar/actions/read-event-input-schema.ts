import { calendarEventIdSchema } from '@shared/calendar/models/calendar-event-id-schema';
import * as z from 'zod';
import type { ZodType } from 'zod';

import { actionTimeSchema } from './action-time-schema';
import type { ReadEventInput } from './read-event-input';

/**
 * Checks the input of `calendar.read-event`.
 */
export const readEventInputSchema: ZodType<ReadEventInput> = z.strictObject({
  eventId: calendarEventIdSchema,
  occurrenceStart: actionTimeSchema
    .optional()
    .describe('For a repeating event: read this occurrence (its occurrenceStart from list-events).'),
});
