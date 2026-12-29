import * as z from 'zod';
import type { ZodType } from 'zod';

import type { ReminderRequest } from './reminder-request';

/**
 * Checks a {@link ReminderRequest}.
 */
export const reminderRequestSchema: ZodType<ReminderRequest> = z.strictObject({
  reminderKey: z.string().min(1).max(2000),
});
