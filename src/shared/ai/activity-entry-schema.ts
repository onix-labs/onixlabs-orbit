import * as z from 'zod';
import type { ZodType } from 'zod';

import { ActivityDecision } from './activity-decision';
import type { ActivityEntry } from './activity-entry';
import { ActivityOutcome } from './activity-outcome';
import { conversationIdSchema } from './conversation-id-schema';
import { orbitPartNameSchema } from './orbit-part-name-schema';

/**
 * Checks an {@link ActivityEntry}.
 */
export const activityEntrySchema: ZodType<ActivityEntry> = z.object({
  id: z.number(),
  at: z.string(),
  agent: orbitPartNameSchema,
  conversationId: z.union([conversationIdSchema, z.undefined()]),
  actionName: z.string(),
  inputSummary: z.string(),
  decision: z.enum(ActivityDecision),
  outcome: z.enum(ActivityOutcome),
  detail: z.string(),
});
