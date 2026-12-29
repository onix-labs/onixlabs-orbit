import * as z from 'zod';
import type { ZodType } from 'zod';

import type { GraphDateTimeDto } from './graph-date-time-dto';
import type { GraphEmailAddressDto } from './graph-email-address-dto';
import type { GraphEventDto } from './graph-event-dto';
import type { GraphResponseStatusDto } from './graph-response-status-dto';

const emailAddress: ZodType<GraphEmailAddressDto> = z.object({
  name: z.string().nullish(),
  address: z.string().nullish(),
});
const responseStatus: ZodType<GraphResponseStatusDto> = z.object({ response: z.string().nullish() });
const dateTime: ZodType<GraphDateTimeDto> = z.object({
  dateTime: z.string().max(40),
  timeZone: z.string().nullish(),
});

/**
 * Checks a Graph `event` at the boundary. Unknown fields are dropped.
 */
export const graphEventDtoSchema: ZodType<GraphEventDto> = z.object({
  id: z.string().min(1).max(1024),
  '@odata.etag': z.string().nullish(),
  iCalUId: z.string().nullish(),
  subject: z.string().nullish(),
  bodyPreview: z.string().nullish(),
  body: z.object({ contentType: z.string().max(16).nullish(), content: z.string().nullish() }).nullish(),
  start: dateTime,
  end: dateTime,
  isAllDay: z.boolean().nullish(),
  isCancelled: z.boolean().nullish(),
  isOrganizer: z.boolean().nullish(),
  location: z.object({ displayName: z.string().nullish() }).nullish(),
  attendees: z
    .array(
      z.object({ type: z.string().nullish(), emailAddress: emailAddress.nullish(), status: responseStatus.nullish() }),
    )
    .nullish(),
  organizer: z.object({ emailAddress: emailAddress.nullish() }).nullish(),
  responseStatus: responseStatus.nullish(),
  onlineMeeting: z.object({ joinUrl: z.string().nullish() }).nullish(),
  onlineMeetingUrl: z.string().nullish(),
  isReminderOn: z.boolean().nullish(),
  reminderMinutesBeforeStart: z.number().nullish(),
  type: z.string().nullish(),
  seriesMasterId: z.string().nullish(),
  originalStartTimeZone: z.string().nullish(),
  originalEndTimeZone: z.string().max(128).nullish(),
  originalStart: z.string().nullish(),
  showAs: z.string().max(32).nullish(),
  sensitivity: z.string().max(32).nullish(),
  categories: z.array(z.string().max(255)).max(50).nullish(),
  hasAttachments: z.boolean().nullish(),
});
