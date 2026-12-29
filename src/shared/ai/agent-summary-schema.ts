import * as z from 'zod';
import type { ZodType } from 'zod';

import type { AgentSummary } from './agent-summary';
import { aiConnectionIdSchema } from './ai-connection-id-schema';
import { orbitPartNameSchema } from './orbit-part-name-schema';

/**
 * Checks an {@link AgentSummary}.
 */
export const agentSummarySchema: ZodType<AgentSummary> = z.object({
  part: orbitPartNameSchema,
  name: z.string(),
  job: z.string(),
  enabled: z.boolean(),
  connectionId: z.union([aiConnectionIdSchema, z.undefined()]),
  model: z.union([z.string(), z.undefined()]),
  backgroundModel: z.union([z.string(), z.undefined()]),
  wakesByItself: z.boolean(),
});
