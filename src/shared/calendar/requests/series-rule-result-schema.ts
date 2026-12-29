import * as z from 'zod';
import type { ZodType } from 'zod';

import { recurrenceRuleSchema } from '../models/recurrence-rule-schema';
import type { SeriesRuleResult } from './series-rule-result';

/**
 * Checks a {@link SeriesRuleResult}.
 */
export const seriesRuleResultSchema: ZodType<SeriesRuleResult> = z.strictObject({
  rule: recurrenceRuleSchema.optional(),
});
