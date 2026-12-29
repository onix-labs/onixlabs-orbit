import * as z from 'zod';
import type { ZodType } from 'zod';

import { calendarEventIdSchema } from './calendar-event-id-schema';
import { eventTimeSchema } from './event-time-schema';
import type { ReminderItem } from './reminder-item';
import { ReminderState } from './reminder-state';

/**
 * Checks a {@link ReminderItem}.
 */
export const reminderItemSchema: ZodType<ReminderItem> = z.strictObject({
  key: z.string().min(1).max(2000),
  state: z.enum(ReminderState),
  eventId: calendarEventIdSchema,
  title: z.string().max(1024),
  start: eventTimeSchema,
  occurrenceStart: eventTimeSchema.optional(),
  onlineMeetingUrl: z.string().max(4096),
  snoozedUntil: z.string().max(40).optional(),
});
