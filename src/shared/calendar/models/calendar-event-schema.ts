import * as z from 'zod';
import type { ZodType } from 'zod';

import { CalendarColor } from './calendar-color';
import { ShowAs } from './show-as';

import { calendarAttendeeSchema } from './calendar-attendee-schema';
import type { CalendarEvent } from './calendar-event';
import { calendarEventIdSchema } from './calendar-event-id-schema';
import { calendarIdSchema } from './calendar-id-schema';
import { calendarPersonSchema } from './calendar-person-schema';
import { eventAttachmentSchema } from './event-attachment-schema';
import { eventTimeSchema } from './event-time-schema';
import { recurrenceRuleSchema } from './recurrence-rule-schema';
import { ResponseStatus } from './response-status';
import { timeZoneSchema } from './time-zone-schema';

/**
 * Checks a {@link CalendarEvent}.
 */
export const calendarEventSchema: ZodType<CalendarEvent> = z.strictObject({
  id: calendarEventIdSchema,
  calendarId: calendarIdSchema,
  uid: z.string().max(1024),
  title: z.string().max(1024),
  location: z.string().max(2048),
  notes: z.string().max(100_000),
  notesHtml: z.string().max(200_000).optional(),
  onlineMeetingUrl: z.string().max(4096),
  isAllDay: z.boolean(),
  start: eventTimeSchema,
  end: eventTimeSchema,
  timeZone: timeZoneSchema,
  endTimeZone: timeZoneSchema.optional(),
  recurrence: recurrenceRuleSchema.optional(),
  exceptionDates: z.array(eventTimeSchema).max(5000),
  recurrenceDates: z.array(eventTimeSchema).max(5000).optional(),
  recurrenceId: eventTimeSchema.optional(),
  isSeriesInstance: z.boolean(),
  attendees: z.array(calendarAttendeeSchema).max(1000),
  organizer: calendarPersonSchema.optional(),
  reminderMinutes: z.int().min(0).max(40_320).optional(),
  moreReminderMinutes: z.array(z.int().min(0).max(40_320)).max(10).optional(),
  showAs: z.enum(ShowAs).optional(),
  isPrivate: z.boolean().optional(),
  categories: z.array(z.string().max(255)).max(50).optional(),
  color: z.enum(CalendarColor).optional(),
  attachments: z.array(eventAttachmentSchema).max(500).optional(),
  hasAttachments: z.boolean().optional(),
  myResponse: z.enum(ResponseStatus),
  isInvitation: z.boolean(),
  isReadOnly: z.boolean(),
  updatedAt: z.string().max(40),
});
