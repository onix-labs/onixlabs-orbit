import * as z from 'zod';
import type { ZodType } from 'zod';

import { TimedReminderDefault } from './timed-reminder-default';
import type { TodoReminderSettings } from './todo-reminder-settings';

/**
 * Checks a {@link TodoReminderSettings}.
 */
export const todoReminderSettingsSchema: ZodType<TodoReminderSettings> = z.strictObject({
  timed: z.enum(TimedReminderDefault),
  allDayTime: z.union([z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/), z.undefined()]),
});
