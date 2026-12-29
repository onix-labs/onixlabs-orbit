import * as z from 'zod';
import type { ZodType } from 'zod';

import type { GraphRecurrenceDto } from './graph-recurrence-dto';

/**
 * Checks a Graph `patternedRecurrence` at the boundary. Unknown fields are dropped.
 */
export const graphRecurrenceDtoSchema: ZodType<GraphRecurrenceDto> = z.object({
  pattern: z.object({
    type: z.string().max(32),
    interval: z.number().int().min(0).max(999).nullish(),
    daysOfWeek: z.array(z.string().max(16)).max(7).nullish(),
    dayOfMonth: z.number().int().min(0).max(31).nullish(),
    month: z.number().int().min(0).max(12).nullish(),
    index: z.string().max(16).nullish(),
    firstDayOfWeek: z.string().max(16).nullish(),
  }),
  range: z.object({
    type: z.string().max(16),
    startDate: z.string().max(10).nullish(),
    endDate: z.string().max(10).nullish(),
    numberOfOccurrences: z.number().int().min(0).max(10_000).nullish(),
    recurrenceTimeZone: z.string().max(128).nullish(),
  }),
});
