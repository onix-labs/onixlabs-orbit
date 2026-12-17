import type { BackgroundBudget } from '@shared/ai/background-budget';
import type { BackgroundBudgetStatus } from '@shared/ai/background-budget-status';
import type { BackgroundSpend } from '@shared/ai/background-spend';
import { BudgetUnit } from '@shared/ai/budget-unit';

import type { AppLogger } from '../../logging/app-logger';
import type { AiNotifier } from '../ai-notifier';
import type { Clock } from '../time/clock';
import type { BackgroundBudgetStore } from './background-budget-store';
import type { BudgetPauseAlert } from './budget-pause-alert';
import type { UsageStore } from './usage-store';

/**
 * Decides whether agents may still work by themselves: once today's or this month's spending on
 * background work reaches the budget, agents stop waking until the day (or month) turns over.
 * Nothing the user asks for directly is ever held back. Every change is pushed to windows, so the
 * pause and today's spend show wherever the user is, and a pause is told once as a notification.
 */
export class BackgroundAllowance {
  // Which pause the user was last told of (`day:2026-12-17` or `month:2026-12`), so each pause is
  // told once; `undefined` while agents run.
  private pause: string | undefined = undefined;

  public constructor(
    private readonly store: BackgroundBudgetStore,
    private readonly usage: UsageStore,
    private readonly clock: Clock,
    private readonly notifier: AiNotifier,
    private readonly logger: AppLogger,
    private readonly alert: BudgetPauseAlert,
  ) {}

  /**
   * Notes a pause already in place as Orbit starts, so the user is not told again of one they were
   * told of before quitting.
   */
  public async start(): Promise<void> {
    this.pause = this.pauseOf(await this.status());
  }

  public async status(): Promise<BackgroundBudgetStatus> {
    const day: string = this.day();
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

  /**
   * Keeps a new budget. A budget lowered below what is spent pauses agents without a notification:
   * the user is looking at it.
   */
  public async setBudget(budget: BackgroundBudget): Promise<BackgroundBudgetStatus> {
    await this.store.save(budget);
    return this.report(false);
  }

  /**
   * Tells windows what background work has now cost, after each call; the first call that reaches a
   * limit also shows a desktop notification, once for that day's (or month's) pause.
   */
  public async announce(): Promise<BackgroundBudgetStatus> {
    return this.report(true);
  }

  private async report(isAlerting: boolean): Promise<BackgroundBudgetStatus> {
    const status: BackgroundBudgetStatus = await this.status();
    const pause: string | undefined = this.pauseOf(status);
    if (pause !== undefined && pause !== this.pause) {
      this.logger.info('ai', 'Background agents are paused: the background budget is used up.');
      if (isAlerting) {
        this.alert.show(status);
      }
    }
    this.pause = pause;
    this.notifier.backgroundBudgetChanged(status);
    return status;
  }

  // The daily limit is named first: it lifts sooner.
  private pauseOf(status: BackgroundBudgetStatus): string | undefined {
    if (!status.isPaused) {
      return undefined;
    }
    const day: string = this.day();
    const budget: BackgroundBudget = status.budget;
    return this.isReached(budget, budget.daily, status.today) ? `day:${day}` : `month:${day.slice(0, 7)}`;
  }

  private day(): string {
    return this.clock.now().toISOString().slice(0, 10);
  }

  private isReached(budget: BackgroundBudget, limit: number | undefined, spend: BackgroundSpend): boolean {
    if (limit === undefined) {
      return false;
    }
    return (budget.unit === BudgetUnit.Tokens ? spend.tokens : spend.cost) >= limit;
  }
}
