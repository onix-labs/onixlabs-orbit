import type { BackgroundBudgetStatus } from '@shared/ai/background-budget-status';
import { describeBackgroundSpend } from '@shared/ai/describe-background-spend';

import type { DesktopNotifier } from '../../dock/desktop-notifier';
import { BudgetPauseAlert } from './budget-pause-alert';

/**
 * {@link BudgetPauseAlert} as a desktop notification, saying which limit was reached and what was
 * spent. Clicking it opens the assistant's Usage page, where the budget is set.
 */
export class DesktopBudgetPauseAlert extends BudgetPauseAlert {
  /**
   * @param notifier Shows the notification.
   * @param openUsage Brings an Orbit window to the assistant's Usage page.
   */
  public constructor(
    private readonly notifier: DesktopNotifier,
    private readonly openUsage: () => void,
  ) {
    super();
  }

  public show(status: BackgroundBudgetStatus): void {
    this.notifier.show({
      title: 'Background agents paused',
      body: `${describeBackgroundSpend(status)}. They start again when the limit resets or you raise it; what you ask for yourself still works.`,
      isSilent: false,
      iconUrl: undefined,
      onClick: this.openUsage,
    });
  }
}
