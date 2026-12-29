import { calendarEventIdSchema } from '@shared/calendar/models/calendar-event-id-schema';
import * as z from 'zod';
import type { ZodType } from 'zod';

import { actionTimeSchema } from './action-time-schema';
import type { DeleteEventInput } from './delete-event-input';

/**
 * Checks the input of `calendar.delete-event`.
 */
export const deleteEventInputSchema: ZodType<DeleteEventInput> = z.strictObject({
  eventId: calendarEventIdSchema,
  occurrenceStart: actionTimeSchema
    .optional()
    .describe('For a repeating event: delete only this occurrence; the whole series if omitted.'),
});
