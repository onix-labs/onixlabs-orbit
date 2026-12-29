import * as z from 'zod';
import type { ZodType } from 'zod';

import { calendarEventIdSchema } from '../models/calendar-event-id-schema';
import type { AttachmentRequest } from './attachment-request';

/**
 * Checks an {@link AttachmentRequest}.
 */
export const attachmentRequestSchema: ZodType<AttachmentRequest> = z.strictObject({
  eventId: calendarEventIdSchema,
  attachmentId: z.string().min(1).max(1024),
  isConfirmed: z.boolean(),
});
