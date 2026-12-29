import * as z from 'zod';
import type { ZodType } from 'zod';

import { CalendarColor } from './calendar-color';
import { ShowAs } from './show-as';

import { attendeeDraftSchema } from './attendee-draft-schema';
import { calendarIdSchema } from './calendar-id-schema';
import type { EventDraft } from './event-draft';
import { eventTimeSchema } from './event-time-schema';
import { isEventTimeText } from './is-event-time-text';
import { recurrenceRuleSchema } from './recurrence-rule-schema';
import { timeZoneSchema } from './time-zone-schema';

/**
 * Checks an {@link EventDraft}: all-day events use dates, timed ones instants, and the end comes
 * after the start.
 */
export const eventDraftSchema: ZodType<EventDraft> = z
  .strictObject({
    calendarId: calendarIdSchema,
    title: z.string().trim().max(1024),
    location: z.string().max(2048),
    notes: z.string().max(100_000),
    notesHtml: z.string().max(200_000).optional(),
    onlineMeetingUrl: z.union([z.literal(''), z.url({ protocol: /^https?$/ }).max(4096)]),
    isAllDay: z.boolean(),
    start: eventTimeSchema,
    end: eventTimeSchema,
    timeZone: timeZoneSchema,
    endTimeZone: timeZoneSchema.optional(),
    recurrence: recurrenceRuleSchema.optional(),
    attendees: z.array(attendeeDraftSchema).max(500),
    reminderMinutes: z.int().min(0).max(40_320).optional(),
    moreReminderMinutes: z.array(z.int().min(0).max(40_320)).max(10).optional(),
    showAs: z.enum(ShowAs).optional(),
    isPrivate: z.boolean().optional(),
    categories: z.array(z.string().trim().min(1).max(255)).max(50).optional(),
    color: z.enum(CalendarColor).optional(),
    addVideoCall: z.boolean().optional(),
    organizerAccountId: z
      .string()
      .regex(/^account-[a-z0-9-]{1,64}$/)
      .optional(),
  })
  .refine(
    (draft: EventDraft): boolean =>
      isEventTimeText(draft.start) &&
      draft.isAllDay === /^\d{4}-\d{2}-\d{2}$/.test(draft.start) &&
      draft.isAllDay === /^\d{4}-\d{2}-\d{2}$/.test(draft.end) &&
      (draft.isAllDay ? draft.end > draft.start : Date.parse(draft.end) > Date.parse(draft.start)),
    { message: 'The end must come after the start, and an all-day event uses dates.' },
  );
