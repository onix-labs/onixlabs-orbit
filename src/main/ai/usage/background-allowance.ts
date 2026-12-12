import type { BackgroundBudget } from '@shared/ai/background-budget';
import type { BackgroundBudgetStatus } from '@shared/ai/background-budget-status';
import type { BackgroundSpend } from '@shared/ai/background-spend';
import { BudgetUnit } from '@shared/ai/budget-unit';

import type { AppLogger } from '../../logging/app-logger';
import type { AiNotifier } from '../ai-notifier';
import type { Clock } from '../time/clock';
import type { BackgroundBudgetStore } from './background-budget-store';
import type { UsageStore } from './usage-store';

/**
 * Decides whether agents may still work by themselves: once today's or this month's spending on
 * background work reaches the budget, agents stop waking until the day (or month) turns over.
 * Nothing the user asks for directly is ever held back. Every change is pushed to windows, so the
 * pause and today's spend show wherever the user is.
 */
export class BackgroundAllowance {
  private wasPaused: boolean = false;

  public constructor(
    private readonly store: BackgroundBudgetStore,
    private readonly usage: UsageStore,
    private readonly clock: Clock,
    private readonly notifier: AiNotifier,
    private readonly logger: AppLogger,
  ) {}

  public async status(): Promise<BackgroundBudgetStatus> {
    const day: string = this.clock.now().toISOString().slice(0, 10);
    const [budget, today, month] = await Promise.all([
      this.store.read(),
      this.usage.backgroundSpend(day),
      this.usage.backgroundSpend(`${day.slice(0, 7)}-01`),
    ]);
    return {
      budget,
      today,
      month,
      isPaused: this.isReached(budget, budget.daily, today) || this.isReached(budget, budget.monthly, month),
    };
  }

  public async isPaused(): Promise<boolean> {
    return (await this.status()).isPaused;
  }

  public async setBudget(budget: BackgroundBudget): Promise<BackgroundBudgetStatus> {
    await this.store.save(budget);
    return this.announce();
  }

  /** Tells windows what background work has now cost, after each call. */
  public async announce(): Promise<BackgroundBudgetStatus> {
    const status: BackgroundBudgetStatus = await this.status();
    if (status.isPaused && !this.wasPaused) {
      this.logger.info('ai', 'Background agents are paused: the background budget is used up.');
    }
    this.wasPaused = status.isPaused;
    this.notifier.backgroundBudgetChanged(status);
    return status;
  }

  private isReached(budget: BackgroundBudget, limit: number | undefined, spend: BackgroundSpend): boolean {
    if (limit === undefined) {
      return false;
    }
    return (budget.unit === BudgetUnit.Tokens ? spend.tokens : spend.cost) >= limit;
  }
}
