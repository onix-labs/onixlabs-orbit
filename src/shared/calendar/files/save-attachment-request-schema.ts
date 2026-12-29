import * as z from 'zod';
import type { ZodType } from 'zod';

import { calendarEventIdSchema } from '../models/calendar-event-id-schema';
import type { SaveAttachmentRequest } from './save-attachment-request';

/**
 * Checks a {@link SaveAttachmentRequest}.
 */
export const saveAttachmentRequestSchema: ZodType<SaveAttachmentRequest> = z.strictObject({
  eventId: calendarEventIdSchema,
  attachmentId: z.string().min(1).max(1024),
});
