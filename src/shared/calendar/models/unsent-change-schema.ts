import * as z from 'zod';
import type { ZodType } from 'zod';

import { calendarEventIdSchema } from './calendar-event-id-schema';
import { calendarIdSchema } from './calendar-id-schema';
import type { UnsentChange } from './unsent-change';
import { UnsentChangeKind } from './unsent-change-kind';
import { unsentVersionSchema } from './unsent-version-schema';

/**
 * Checks an {@link UnsentChange}.
 */
export const unsentChangeSchema: ZodType<UnsentChange> = z.strictObject({
  id: z.int().min(1),
  kind: z.enum(UnsentChangeKind),
  calendarId: calendarIdSchema,
  calendarName: z.string().max(1024),
  eventId: calendarEventIdSchema,
  summary: z.string().max(2048),
  message: z.string().max(1000),
  mine: unsentVersionSchema.optional(),
  theirs: unsentVersionSchema.optional(),
  createdAt: z.string().max(40),
});
