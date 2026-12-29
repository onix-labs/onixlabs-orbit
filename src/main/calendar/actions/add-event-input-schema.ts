import { calendarIdSchema } from '@shared/calendar/models/calendar-id-schema';
import { timeZoneSchema } from '@shared/calendar/models/time-zone-schema';
import * as z from 'zod';
import type { ZodType } from 'zod';

import { actionTimeSchema } from './action-time-schema';
import type { AddEventInput } from './add-event-input';
import { simpleRepeatSchema } from './simple-repeat-schema';

/**
 * Checks the input of `calendar.add-event`. Strict, so attendees can never slip in.
 */
export const addEventInputSchema: ZodType<AddEventInput> = z.strictObject({
  title: z.string().trim().min(1).max(500),
  start: actionTimeSchema,
  end: actionTimeSchema.describe('Exclusive. For an all-day event, the day after the last day.'),
  timeZone: timeZoneSchema.optional().describe("The IANA zone the event is planned in; the user's if omitted."),
  location: z.string().max(500).optional(),
  notes: z.string().max(20_000).optional(),
  onlineMeetingUrl: z
    .url({ protocol: /^https$/ })
    .max(2048)
    .optional(),
  reminderMinutes: z.int().min(0).max(40_320).optional(),
  calendarId: calendarIdSchema.optional().describe("The calendar; the user's default if omitted."),
  repeat: simpleRepeatSchema.optional(),
});
