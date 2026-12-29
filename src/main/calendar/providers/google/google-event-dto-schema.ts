import * as z from 'zod';
import type { ZodType } from 'zod';

import { googleAttendeeDtoSchema } from './google-attendee-dto-schema';
import type { GoogleEventDto } from './google-event-dto';
import type { GoogleEventTimeDto } from './google-event-time-dto';
import type { GooglePersonDto } from './google-person-dto';
import type { GoogleReminderDto } from './google-reminder-dto';

const time: ZodType<GoogleEventTimeDto> = z.object({
  date: z.string().max(10).nullish(),
  dateTime: z.string().max(40).nullish(),
  timeZone: z.string().max(64).nullish(),
});
const person: ZodType<GooglePersonDto> = z.object({
  email: z.string().max(320).nullish(),
  displayName: z.string().max(1024).nullish(),
  self: z.boolean().nullish(),
});
const reminder: ZodType<GoogleReminderDto> = z.object({
  method: z.string().max(16).nullish(),
  minutes: z.number().int().min(0).max(40_320),
});

/**
 * Checks a Google Calendar `Event` at the boundary. Unknown fields are dropped.
 */
export const googleEventDtoSchema: ZodType<GoogleEventDto> = z.object({
  id: z.string().min(1).max(1024),
  etag: z.string().max(256).nullish(),
  status: z.string().max(16).nullish(),
  summary: z.string().max(10_000).nullish(),
  description: z.string().max(100_000).nullish(),
  location: z.string().max(10_000).nullish(),
  start: time.nullish(),
  end: time.nullish(),
  recurringEventId: z.string().max(1024).nullish(),
  originalStartTime: time.nullish(),
  recurrence: z.array(z.string().max(10_000)).max(100).nullish(),
  iCalUID: z.string().max(1024).nullish(),
  sequence: z.number().int().nullish(),
  organizer: person.nullish(),
  attendees: z.array(googleAttendeeDtoSchema).max(2000).nullish(),
  reminders: z.object({ useDefault: z.boolean().nullish(), overrides: z.array(reminder).max(10).nullish() }).nullish(),
  hangoutLink: z.string().max(2048).nullish(),
  transparency: z.string().max(16).nullish(),
  visibility: z.string().max(16).nullish(),
  colorId: z.string().max(8).nullish(),
  attachments: z
    .array(
      z.object({
        fileUrl: z.string().max(4096).nullish(),
        title: z.string().max(1024).nullish(),
        mimeType: z.string().max(255).nullish(),
        fileId: z.string().max(1024).nullish(),
      }),
    )
    .max(25)
    .nullish(),
  conferenceData: z
    .object({
      entryPoints: z
        .array(z.object({ entryPointType: z.string().max(16).nullish(), uri: z.string().max(2048).nullish() }))
        .max(20)
        .nullish(),
    })
    .nullish(),
});
