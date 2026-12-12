import type { BackgroundBudget } from './background-budget';
import { BudgetUnit } from './budget-unit';

/**
 * The budget until the user sets one: a dollar a day and twenty a month, enough for a busy inbox on
 * a small model, while a costly model on a flood of mail stops well short of a real bill.
 */
export const defaultBackgroundBudget: BackgroundBudget = { unit: BudgetUnit.Dollars, daily: 1, monthly: 20 };
