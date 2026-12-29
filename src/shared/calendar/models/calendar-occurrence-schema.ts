import * as z from 'zod';
import type { ZodType } from 'zod';

import { CalendarColor } from './calendar-color';
import { calendarEventIdSchema } from './calendar-event-id-schema';
import { calendarIdSchema } from './calendar-id-schema';
import type { CalendarOccurrence } from './calendar-occurrence';
import { eventTimeSchema } from './event-time-schema';
import { hexColorSchema } from './hex-color-schema';
import { ResponseStatus } from './response-status';
import { ShowAs } from './show-as';
import { timeZoneSchema } from './time-zone-schema';

/**
 * Checks a {@link CalendarOccurrence}.
 */
export const calendarOccurrenceSchema: ZodType<CalendarOccurrence> = z.strictObject({
  eventId: calendarEventIdSchema,
  calendarId: calendarIdSchema,
  uid: z.string().max(1024),
  occurrenceStart: eventTimeSchema.optional(),
  title: z.string().max(1024),
  location: z.string().max(2048),
  onlineMeetingUrl: z.string().max(4096),
  isAllDay: z.boolean(),
  start: eventTimeSchema,
  end: eventTimeSchema,
  timeZone: timeZoneSchema,
  isRecurring: z.boolean(),
  isInvitation: z.boolean(),
  myResponse: z.enum(ResponseStatus),
  hasAttendees: z.boolean(),
  reminderMinutes: z.int().min(0).max(40_320).optional(),
  moreReminderMinutes: z.array(z.int().min(0).max(40_320)).max(10).optional(),
  color: z.enum(CalendarColor),
  categories: z.array(z.string().max(255)).max(50).optional(),
  categoryColor: hexColorSchema.optional(),
  isReadOnly: z.boolean(),
  isUnsaved: z.boolean().optional(),
  showAs: z.enum(ShowAs).optional(),
  isRepeatApproximate: z.boolean().optional(),
});
