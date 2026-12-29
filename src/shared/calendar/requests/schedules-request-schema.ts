import * as z from 'zod';
import type { ZodType } from 'zod';

import { calendarIdSchema } from '../models/calendar-id-schema';
import type { SchedulesRequest } from './schedules-request';

/** At most two weeks, so a request can't ask a service for years of anyone's diary. */
const longestSpan: number = 14 * 86_400_000;

/**
 * Checks a {@link SchedulesRequest}.
 */
export const schedulesRequestSchema: ZodType<SchedulesRequest> = z
  .strictObject({
    calendarId: calendarIdSchema,
    emails: z.array(z.email().max(320)).max(50),
    optionalEmails: z.array(z.email().max(320)).max(50),
    start: z.iso.datetime({ offset: true }),
    end: z.iso.datetime({ offset: true }),
    durationMinutes: z
      .int()
      .min(5)
      .max(24 * 60),
    ignoreEventId: z.string().max(200).optional(),
  })
  .refine(
    (request: SchedulesRequest): boolean => {
      const span: number = Date.parse(request.end) - Date.parse(request.start);
      return span > 0 && span <= longestSpan;
    },
    { message: 'The span must end after it starts, and last at most two weeks.' },
  );
