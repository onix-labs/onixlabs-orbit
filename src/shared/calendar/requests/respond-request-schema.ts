import { z, type ZodType } from 'zod';

import { calendarEventIdSchema } from '../models/calendar-event-id-schema';
import { InvitationResponse } from '../models/invitation-response';
import type { RespondRequest } from './respond-request';

/**
 * Checks a {@link RespondRequest}.
 */
export const respondRequestSchema: ZodType<RespondRequest> = z.strictObject({
  eventId: calendarEventIdSchema,
  response: z.enum(InvitationResponse),
  comment: z.string().max(2000).optional(),
});
