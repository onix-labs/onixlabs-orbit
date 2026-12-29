import * as z from 'zod';
import type { ZodType } from 'zod';

import { eventAttachmentChangesSchema } from '../files/event-attachment-changes-schema';
import { calendarEventIdSchema } from '../models/calendar-event-id-schema';
import { EditScope } from '../models/edit-scope';
import { eventDraftSchema } from '../models/event-draft-schema';
import { eventTimeSchema } from '../models/event-time-schema';
import type { SaveEventRequest } from './save-event-request';

/**
 * Checks a {@link SaveEventRequest}.
 */
export const saveEventRequestSchema: ZodType<SaveEventRequest> = z.strictObject({
  eventId: calendarEventIdSchema.optional(),
  scope: z.enum(EditScope),
  occurrenceStart: eventTimeSchema.optional(),
  draft: eventDraftSchema,
  repeatChanged: z.boolean().optional(),
  notifyAttendees: z.boolean().optional(),
  attachments: eventAttachmentChangesSchema.optional(),
});
