import { BudgetUnit } from '@shared/ai/budget-unit';
import { describe, expect, it } from 'vitest';

import type { DesktopNotification } from '../../dock/desktop-notification';
import { DesktopNotifier } from '../../dock/desktop-notifier';
import { DesktopBudgetPauseAlert } from './desktop-budget-pause-alert';

class RecordingDesktopNotifier extends DesktopNotifier {
  public readonly shown: Array<DesktopNotification> = [];

  public show(notification: DesktopNotification): void {
    this.shown.push(notification);
  }
}

describe('DesktopBudgetPauseAlert', (): void => {
  it('says agents paused and which limit was reached, and opens Usage when clicked', (): void => {
    const notifier: RecordingDesktopNotifier = new RecordingDesktopNotifier();
    let opened: number = 0;
    const alert: DesktopBudgetPauseAlert = new DesktopBudgetPauseAlert(notifier, (): void => {
      opened += 1;
    });

    alert.show({
      budget: { unit: BudgetUnit.Dollars, daily: 1, monthly: 20 },
      today: { tokens: 0, cost: 1.02, costIsEstimate: false },
      month: { tokens: 0, cost: 3, costIsEstimate: false },
      isPaused: true,
    });
    notifier.shown[0]?.onClick();

    expect(notifier.shown).toHaveLength(1);
    expect(notifier.shown[0]?.title).toBe('Background agents paused');
    expect(notifier.shown[0]?.body).toContain('Background work today: $1.02 of $1.00.');
    expect(opened).toBe(1);
  });
});
