import * as z from 'zod';
import type { ZodType } from 'zod';

import { calendarEventSchema } from '../models/calendar-event-schema';
import type { RespondResult } from './respond-result';

/**
 * Checks a {@link RespondResult}.
 */
export const respondResultSchema: ZodType<RespondResult> = z.strictObject({
  event: calendarEventSchema,
  replyIcs: z.string().max(1_000_000).optional(),
  replyTo: z.string().max(320).optional(),
  isReplySent: z.boolean().optional(),
});
