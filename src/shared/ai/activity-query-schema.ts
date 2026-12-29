import * as z from 'zod';
import type { ZodType } from 'zod';

import { ActivityDecision } from './activity-decision';
import type { ActivityQuery } from './activity-query';
import { orbitPartNameSchema } from './orbit-part-name-schema';

/**
 * Checks an {@link ActivityQuery}.
 */
export const activityQuerySchema: ZodType<ActivityQuery> = z.strictObject({
  agent: z.union([orbitPartNameSchema, z.undefined()]),
  decision: z.union([z.enum(ActivityDecision), z.undefined()]),
  text: z.string().max(200),
  limit: z.number().int().min(1).max(5000),
});
