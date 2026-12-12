import { z, type ZodType } from 'zod';

import type { BackgroundSpend } from './background-spend';

/**
 * Checks a {@link BackgroundSpend}.
 */
export const backgroundSpendSchema: ZodType<BackgroundSpend> = z.object({
  tokens: z.number(),
  cost: z.number(),
  costIsEstimate: z.boolean(),
});
