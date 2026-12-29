import * as z from 'zod';
import type { ZodType } from 'zod';

import { busyBlockSchema } from './busy-block-schema';
import type { PersonSchedule } from './person-schedule';
import { ScheduleStatus } from './schedule-status';
import { workingHoursSchema } from './working-hours-schema';

/**
 * Checks a {@link PersonSchedule}.
 */
export const personScheduleSchema: ZodType<PersonSchedule> = z.strictObject({
  email: z.string().max(320),
  status: z.enum(ScheduleStatus),
  busy: z.array(busyBlockSchema).max(2000),
  workingHours: workingHoursSchema.optional(),
});
