import * as z from 'zod';
import type { ZodType } from 'zod';

import { Weekday } from '../time/weekday';
import { timeZoneSchema } from './time-zone-schema';
import type { WorkingHours } from './working-hours';

/**
 * Checks {@link WorkingHours}.
 */
export const workingHoursSchema: ZodType<WorkingHours> = z.strictObject({
  days: z.array(z.enum(Weekday)).max(7),
  start: z.int().min(0).max(1440),
  end: z.int().min(0).max(1440),
  timeZone: timeZoneSchema,
});
