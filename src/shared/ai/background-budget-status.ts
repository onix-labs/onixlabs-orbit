import type { BackgroundBudget } from './background-budget';
import type { BackgroundSpend } from './background-spend';

/**
 * The background budget, what has been spent against it today and this month, and whether agents
 * are paused because a limit was reached. Days and months are counted in UTC.
 */
export interface BackgroundBudgetStatus {
  readonly budget: BackgroundBudget;
  readonly today: BackgroundSpend;
  readonly month: BackgroundSpend;
  readonly isPaused: boolean;
}
