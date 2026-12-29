import * as z from 'zod';
import type { ZodType } from 'zod';

import { calendarEventIdSchema } from '../models/calendar-event-id-schema';
import { EditScope } from '../models/edit-scope';
import { eventTimeSchema } from '../models/event-time-schema';
import type { DeleteEventRequest } from './delete-event-request';

/**
 * Checks a {@link DeleteEventRequest}.
 */
export const deleteEventRequestSchema: ZodType<DeleteEventRequest> = z.strictObject({
  eventId: calendarEventIdSchema,
  scope: z.enum(EditScope),
  occurrenceStart: eventTimeSchema.optional(),
  notifyAttendees: z.boolean().optional(),
});
