import * as z from 'zod';
import type { ZodType } from 'zod';

import type { GraphDateTimeDto } from './graph-date-time-dto';
import type { GraphScheduleDto } from './graph-schedule-dto';

const dateTime: ZodType<GraphDateTimeDto> = z.object({
  dateTime: z.string().max(40),
  timeZone: z.string().max(100).nullish(),
});

/**
 * Checks Graph's `getSchedule` answer, keeping what Orbit reads.
 */
export const graphSchedulesDtoSchema: ZodType<ReadonlyArray<GraphScheduleDto>> = z
  .object({
    value: z
      .array(
        z.object({
          scheduleId: z.string().max(320),
          scheduleItems: z
            .array(z.object({ status: z.string().max(40).nullish(), start: dateTime, end: dateTime }))
            .max(2000)
            .nullish(),
          workingHours: z
            .object({
              daysOfWeek: z.array(z.string().max(20)).max(7).nullish(),
              startTime: z.string().max(40).nullish(),
              endTime: z.string().max(40).nullish(),
              timeZone: z.object({ name: z.string().max(100).nullish() }).nullish(),
            })
            .nullish(),
          error: z
            .object({ message: z.string().max(2000).nullish(), responseCode: z.string().max(200).nullish() })
            .nullish(),
        }),
      )
      .max(100),
  })
  .transform((page: { value: ReadonlyArray<GraphScheduleDto> }): ReadonlyArray<GraphScheduleDto> => page.value);
