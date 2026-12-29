import { calendarIdSchema } from '@shared/calendar/models/calendar-id-schema';
import { timeZoneSchema } from '@shared/calendar/models/time-zone-schema';
import * as z from 'zod';
import type { ZodType } from 'zod';

import { actionTimeSchema } from './action-time-schema';
import type { BookMeetingInput } from './book-meeting-input';
import { simpleRepeatSchema } from './simple-repeat-schema';

/**
 * Checks the input of `calendar.book-meeting`.
 */
export const bookMeetingInputSchema: ZodType<BookMeetingInput> = z.strictObject({
  title: z.string().trim().min(1).max(500),
  start: actionTimeSchema,
  end: actionTimeSchema,
  timeZone: timeZoneSchema.optional(),
  location: z.string().max(500).optional(),
  notes: z.string().max(20_000).optional(),
  onlineMeetingUrl: z
    .url({ protocol: /^https$/ })
    .max(2048)
    .optional(),
  reminderMinutes: z.int().min(0).max(40_320).optional(),
  calendarId: calendarIdSchema
    .optional()
    .describe('A Microsoft, Google or iCloud calendar, which sends the invitations.'),
  repeat: simpleRepeatSchema.optional(),
  attendees: z
    .array(
      z.strictObject({
        email: z.email(),
        name: z.string().max(200).default(''),
        isOptional: z.boolean().default(false),
      }),
    )
    .min(1)
    .max(100),
});
