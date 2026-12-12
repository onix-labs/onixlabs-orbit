import type { BackgroundSpend } from '@shared/ai/background-spend';
import { BudgetUnit } from '@shared/ai/budget-unit';
import { describe, expect, it } from 'vitest';

import { describeBackgroundSpend } from './describe-background-spend';

const little: BackgroundSpend = { tokens: 14_200, cost: 0.0856, costIsEstimate: true };
const lots: BackgroundSpend = { tokens: 2_000_000, cost: 20, costIsEstimate: false };

describe('describeBackgroundSpend', (): void => {
  it('says today’s spend against the daily limit, marking an estimate', (): void => {
    expect(
      describeBackgroundSpend({
        budget: { unit: BudgetUnit.Dollars, daily: 1, monthly: 20 },
        today: little,
        month: little,
        isPaused: false,
      }),
    ).toBe('Background work today: ≈ $0.09 of $1.00');
  });

  it('counts tokens when the budget is in tokens', (): void => {
    expect(
      describeBackgroundSpend({
        budget: { unit: BudgetUnit.Tokens, daily: 50_000, monthly: undefined },
        today: little,
        month: little,
        isPaused: false,
      }),
    ).toBe('Background work today: 14,200 tokens of 50,000 tokens');
  });

  it('speaks of the month when it is the month’s limit that was reached', (): void => {
    expect(
      describeBackgroundSpend({
        budget: { unit: BudgetUnit.Dollars, daily: undefined, monthly: 20 },
        today: little,
        month: lots,
        isPaused: true,
      }),
    ).toBe('Background work this month: $20.00 of $20.00');
  });
});
