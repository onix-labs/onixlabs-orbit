import * as z from 'zod';
import type { ZodType } from 'zod';

import type { GraphAutomaticRepliesDto } from './graph-automatic-replies-dto';
import type { GraphDateTimeZoneDto } from './graph-date-time-zone-dto';

const dateTimeZone: ZodType<GraphDateTimeZoneDto> = z.object({
  dateTime: z.string().max(64),
  timeZone: z.string().max(128).nullish(),
});

/**
 * Checks a {@link GraphAutomaticRepliesDto}.
 */
export const graphAutomaticRepliesSchema: ZodType<GraphAutomaticRepliesDto> = z.object({
  status: z.string().max(32).nullish(),
  externalAudience: z.string().max(32).nullish(),
  scheduledStartDateTime: dateTimeZone.nullish(),
  scheduledEndDateTime: dateTimeZone.nullish(),
  internalReplyMessage: z.string().max(200_000).nullish(),
  externalReplyMessage: z.string().max(200_000).nullish(),
});
