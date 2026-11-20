import { z, type ZodType } from 'zod';

import { RepeatFrequency } from './repeat-frequency';
import type { RepeatRule } from './repeat-rule';
import { Weekday } from './weekday';

/**
 * Checks a {@link RepeatRule}.
 */
export const repeatRuleSchema: ZodType<RepeatRule> = z.strictObject({
  frequency: z.enum(RepeatFrequency),
  interval: z.int().min(1).max(999),
  weekdays: z.array(z.enum(Weekday)).max(7),
});
