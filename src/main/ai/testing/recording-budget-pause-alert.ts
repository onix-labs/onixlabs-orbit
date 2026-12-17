import type { BackgroundBudgetStatus } from '@shared/ai/background-budget-status';

import { BudgetPauseAlert } from '../usage/budget-pause-alert';

/**
 * A {@link BudgetPauseAlert} that keeps each pause it was asked to tell of.
 */
export class RecordingBudgetPauseAlert extends BudgetPauseAlert {
  public readonly shown: Array<BackgroundBudgetStatus> = [];

  public show(status: BackgroundBudgetStatus): void {
    this.shown.push(status);
  }
}
