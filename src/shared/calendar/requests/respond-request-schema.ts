import * as z from 'zod';
import type { ZodType } from 'zod';

import { calendarEventIdSchema } from '../models/calendar-event-id-schema';
import { InvitationResponse } from '../models/invitation-response';
import type { RespondRequest } from './respond-request';

/**
 * Checks a {@link RespondRequest}.
 */
export const respondRequestSchema: ZodType<RespondRequest> = z
  .strictObject({
    eventId: calendarEventIdSchema,
    response: z.enum(InvitationResponse),
    comment: z.string().max(2000).optional(),
    proposedStart: z.iso.datetime({ offset: true }).optional(),
    proposedEnd: z.iso.datetime({ offset: true }).optional(),
  })
  .refine(
    (request: RespondRequest): boolean =>
      (request.proposedStart === undefined) === (request.proposedEnd === undefined) &&
      (request.proposedStart === undefined ||
        Date.parse(request.proposedEnd ?? '') > Date.parse(request.proposedStart)),
    { message: 'A proposed time has a start and a later end.' },
  );
