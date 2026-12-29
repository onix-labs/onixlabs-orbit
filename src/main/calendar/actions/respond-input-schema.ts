import { calendarEventIdSchema } from '@shared/calendar/models/calendar-event-id-schema';
import { InvitationResponse } from '@shared/calendar/models/invitation-response';
import * as z from 'zod';
import type { ZodType } from 'zod';

import type { RespondInput } from './respond-input';

/**
 * Checks the input of `calendar.respond-to-invitation`.
 */
export const respondInputSchema: ZodType<RespondInput> = z.strictObject({
  eventId: calendarEventIdSchema,
  response: z.enum(InvitationResponse),
  comment: z.string().max(2000).optional(),
});
