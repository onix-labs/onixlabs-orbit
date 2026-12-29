import * as z from 'zod';
import type { ZodType } from 'zod';

import { AiPreset } from './ai-preset';
import { orbitPartNameSchema } from './orbit-part-name-schema';
import type { UsageRow } from './usage-row';

/**
 * Checks a {@link UsageRow}.
 */
export const usageRowSchema: ZodType<UsageRow> = z.object({
  day: z.string(),
  provider: z.enum(AiPreset),
  model: z.string(),
  agent: orbitPartNameSchema,
  inputTokens: z.number(),
  outputTokens: z.number(),
  cost: z.union([z.number(), z.undefined()]),
  costIsEstimate: z.boolean(),
});
