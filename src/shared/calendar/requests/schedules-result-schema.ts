import * as z from 'zod';
import type { ZodType } from 'zod';

import { busyBlockSchema } from '../models/busy-block-schema';
import { personScheduleSchema } from '../models/person-schedule-schema';
import type { SchedulesResult } from './schedules-result';

/**
 * Checks a {@link SchedulesResult}.
 */
export const schedulesResultSchema: ZodType<SchedulesResult> = z.strictObject({
  mine: z.array(busyBlockSchema).max(2000),
  people: z.array(personScheduleSchema).max(50),
  suggestions: z
    .array(z.strictObject({ start: z.iso.datetime({ offset: true }), end: z.iso.datetime({ offset: true }) }))
    .max(20),
});
