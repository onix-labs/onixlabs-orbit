import * as z from 'zod';
import type { ZodType } from 'zod';

import type { GoogleFreeBusyDto } from './google-free-busy-dto';

/**
 * Checks Google's `freeBusy` answer, keeping each calendar's busy times and errors by address.
 */
export const googleFreeBusyDtoSchema: ZodType<Readonly<Record<string, GoogleFreeBusyDto>>> = z
  .object({
    calendars: z
      .record(
        z.string().max(320),
        z.object({
          busy: z
            .array(z.object({ start: z.string().max(40), end: z.string().max(40) }))
            .max(2000)
            .nullish(),
          errors: z
            .array(z.object({ domain: z.string().max(100).nullish(), reason: z.string().max(100).nullish() }))
            .max(20)
            .nullish(),
        }),
      )
      .default({}),
  })
  .transform(
    (answer: { calendars: Readonly<Record<string, GoogleFreeBusyDto>> }): Readonly<Record<string, GoogleFreeBusyDto>> =>
      answer.calendars,
  );
