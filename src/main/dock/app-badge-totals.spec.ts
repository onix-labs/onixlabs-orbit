import { describe, expect, it } from 'vitest';

import { AppBadge } from './app-badge';
import { AppBadgeTotals } from './app-badge-totals';

class RecordedBadge extends AppBadge {
  public readonly shown: Array<string> = [];

  public show(count: number, hasUnread: boolean): void {
    this.shown.push(`${String(count)}:${String(hasUnread)}`);
  }
}

describe('AppBadgeTotals', (): void => {
  it('adds the parts’ counts together on the one icon', (): void => {
    const badge: RecordedBadge = new RecordedBadge();
    const totals: AppBadgeTotals = new AppBadgeTotals(badge);
    const dock: AppBadge = totals.share();
    const mail: AppBadge = totals.share();

    dock.show(2, true);
    mail.show(5, false);
    mail.show(0, false);

    expect(badge.shown).toEqual(['2:true', '7:true', '2:true']);
  });
});
