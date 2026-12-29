import * as z from 'zod';
import type { ZodType } from 'zod';

import type { SnoozeRequest } from './snooze-request';

/**
 * Checks a {@link SnoozeRequest}.
 */
export const snoozeRequestSchema: ZodType<SnoozeRequest> = z.strictObject({
  reminderKey: z.string().min(1).max(2000),
  minutes: z.int().min(1).max(1440),
});
