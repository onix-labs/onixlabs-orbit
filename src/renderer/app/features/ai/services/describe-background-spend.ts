import type { BackgroundBudget } from '@shared/ai/background-budget';
import type { BackgroundBudgetStatus } from '@shared/ai/background-budget-status';
import type { BackgroundSpend } from '@shared/ai/background-spend';
import { BudgetUnit } from '@shared/ai/budget-unit';

const tokens: Intl.NumberFormat = new Intl.NumberFormat('en');

function amount(budget: BackgroundBudget, value: number): string {
  return budget.unit === BudgetUnit.Tokens ? `${tokens.format(value)} tokens` : `$${value.toFixed(2)}`;
}

function spent(budget: BackgroundBudget, spend: BackgroundSpend): number {
  return budget.unit === BudgetUnit.Tokens ? spend.tokens : spend.cost;
}

/**
 * Says what agents have spent on background work against the budget: today's spend, or this
 * month's when it is the month's limit that has been reached.
 * @param status The budget's status.
 * @returns Returns the sentence.
 */
export function describeBackgroundSpend(status: BackgroundBudgetStatus): string {
  const budget: BackgroundBudget = status.budget;
  const isMonthReached: boolean = budget.monthly !== undefined && spent(budget, status.month) >= budget.monthly;
  const isDayReached: boolean = budget.daily !== undefined && spent(budget, status.today) >= budget.daily;
  const isMonth: boolean = isMonthReached && !isDayReached;
  const period: string = isMonth ? 'this month' : 'today';
  const spend: BackgroundSpend = isMonth ? status.month : status.today;
  const limit: number | undefined = isMonth ? budget.monthly : budget.daily;
  const estimate: string = budget.unit === BudgetUnit.Dollars && spend.costIsEstimate ? '≈ ' : '';
  const of: string = limit === undefined ? '' : ` of ${amount(budget, limit)}`;
  return `Background work ${period}: ${estimate}${amount(budget, spent(budget, spend))}${of}`;
}
