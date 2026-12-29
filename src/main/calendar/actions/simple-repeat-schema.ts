import { RecurrenceFrequency } from '@shared/calendar/models/recurrence-frequency';
import * as z from 'zod';
import type { ZodType } from 'zod';

import { actionTimeSchema } from './action-time-schema';
import type { SimpleRepeat } from './simple-repeat';

/**
 * Checks a {@link SimpleRepeat}.
 */
export const simpleRepeatSchema: ZodType<SimpleRepeat> = z.strictObject({
  frequency: z.enum(RecurrenceFrequency),
  interval: z.int().min(1).max(99).default(1),
  count: z.int().min(1).max(500).optional().describe('Stop after this many occurrences.'),
  until: actionTimeSchema.optional().describe('Stop after this date.'),
});
