import { EditScope } from '@shared/calendar/models/edit-scope';
import { InvitationResponse } from '@shared/calendar/models/invitation-response';
import { recurrenceRuleSchema } from '@shared/calendar/models/recurrence-rule-schema';
import * as z from 'zod';
import type { ZodType } from 'zod';

import { EventField } from './event-field';
import type { OutboxPayload } from './outbox-payload';

/**
 * Checks an {@link OutboxPayload} read back from the database.
 */
export const outboxPayloadSchema: ZodType<OutboxPayload> = z.object({
  remoteId: z.string().optional(),
  etag: z.string().optional(),
  seriesRemoteId: z.string().optional(),
  uid: z.string().optional(),
  scope: z.enum(EditScope).optional(),
  originalStart: z.string().optional(),
  repeat: z.object({ rule: recurrenceRuleSchema.optional() }).optional(),
  fields: z.array(z.enum(EventField)).max(20).optional(),
  response: z.enum(InvitationResponse).optional(),
  comment: z.string().optional(),
  proposedStart: z.string().optional(),
  proposedEnd: z.string().optional(),
  addVideoCall: z.boolean().optional(),
  notifyAttendees: z.boolean().optional(),
  file: z
    .object({ id: z.string(), name: z.string(), contentType: z.string(), size: z.number().int().min(0) })
    .optional(),
  removal: z.object({ id: z.string(), name: z.string(), size: z.number().int().min(0) }).optional(),
});
