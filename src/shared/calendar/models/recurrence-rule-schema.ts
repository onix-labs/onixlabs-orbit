import * as z from 'zod';
import type { ZodType } from 'zod';

import { Weekday } from '../time/weekday';
import { eventTimeSchema } from './event-time-schema';
import { RecurrenceFrequency } from './recurrence-frequency';
import type { RecurrenceRule } from './recurrence-rule';

/**
 * Checks a {@link RecurrenceRule}.
 */
export const recurrenceRuleSchema: ZodType<RecurrenceRule> = z.strictObject({
  frequency: z.enum(RecurrenceFrequency),
  interval: z.int().min(1).max(999),
  count: z.int().min(1).max(10_000).optional(),
  until: eventTimeSchema.optional(),
  byDay: z.array(z.strictObject({ weekday: z.enum(Weekday), ordinal: z.int().min(-53).max(53).optional() })).max(7 * 6),
  byMonthDay: z.array(z.int().min(-31).max(31)).max(62),
  byMonth: z.array(z.int().min(1).max(12)).max(12),
  bySetPosition: z.array(z.int().min(-366).max(366)).max(10),
  weekStart: z.enum(Weekday),
  byWeekNumber: z.array(z.int().min(-53).max(53)).max(106).optional(),
  byYearDay: z.array(z.int().min(-366).max(366)).max(732).optional(),
  original: z.string().max(2000).optional(),
});
