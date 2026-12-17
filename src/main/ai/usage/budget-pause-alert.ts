import type { BackgroundBudgetStatus } from '@shared/ai/background-budget-status';

/**
 * Tells the user, outside Orbit's windows, that background agents have paused because a limit of
 * the background budget was reached. Behind an abstraction so the allowance is tested without the
 * system's notifications.
 */
export abstract class BudgetPauseAlert {
  /**
   * @param status The budget's status, paused.
   */
  public abstract show(status: BackgroundBudgetStatus): void;
}
