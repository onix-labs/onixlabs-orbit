import * as z from 'zod';
import type { ZodType } from 'zod';

import type { BackgroundBudget } from './background-budget';
import { BudgetUnit } from './budget-unit';

const limitSchema: z.ZodNumber = z.number().positive().max(1_000_000_000);

/**
 * Checks a {@link BackgroundBudget}.
 */
export const backgroundBudgetSchema: ZodType<BackgroundBudget> = z.strictObject({
  unit: z.enum(BudgetUnit),
  daily: z.union([limitSchema, z.undefined()]),
  monthly: z.union([limitSchema, z.undefined()]),
});
