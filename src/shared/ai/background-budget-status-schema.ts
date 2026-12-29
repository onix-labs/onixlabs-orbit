import * as z from 'zod';
import type { ZodType } from 'zod';

import type { BackgroundBudgetStatus } from './background-budget-status';
import { backgroundBudgetSchema } from './background-budget-schema';
import { backgroundSpendSchema } from './background-spend-schema';

/**
 * Checks a {@link BackgroundBudgetStatus}.
 */
export const backgroundBudgetStatusSchema: ZodType<BackgroundBudgetStatus> = z.object({
  budget: backgroundBudgetSchema,
  today: backgroundSpendSchema,
  month: backgroundSpendSchema,
  isPaused: z.boolean(),
});
