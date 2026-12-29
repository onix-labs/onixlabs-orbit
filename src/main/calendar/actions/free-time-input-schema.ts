import * as z from 'zod';
import type { ZodType } from 'zod';

import type { FreeTimeInput } from './free-time-input';

/**
 * Checks the input of `calendar.find-free-time`.
 */
export const freeTimeInputSchema: ZodType<FreeTimeInput> = z.strictObject({
  start: z.iso.datetime({ offset: true }).describe('Look from here (ISO 8601 with offset).'),
  end: z.iso.datetime({ offset: true }).describe('Look until here; at most 60 days after the start.'),
  durationMinutes: z.int().min(5).max(600).describe('How long the free time must be.'),
  workingHoursOnly: z.boolean().default(true).describe("Only inside the user's working hours and days."),
});
