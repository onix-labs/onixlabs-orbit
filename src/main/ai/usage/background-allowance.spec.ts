import { OrbitPartName } from '@shared/actions/orbit-part-name';
import { AiPreset } from '@shared/ai/ai-preset';
import type { BackgroundBudgetStatus } from '@shared/ai/background-budget-status';
import { BudgetUnit } from '@shared/ai/budget-unit';
import { defaultBackgroundBudget } from '@shared/ai/default-background-budget';
import { beforeEach, describe, expect, it } from 'vitest';

import { AiTestBed } from '../testing/ai-test-bed';

describe('BackgroundAllowance', (): void => {
  let bed: AiTestBed;

  async function spend(
    model: string,
    inputTokens: number,
    outputTokens: number,
    isBackground: boolean,
    provider: AiPreset = AiPreset.Anthropic,
  ): Promise<void> {
    await bed.usage.record({
      provider,
      model,
      agent: OrbitPartName.Mail,
      usage: { inputTokens, outputTokens, cost: undefined },
      isBackground,
    });
  }

  beforeEach(async (): Promise<void> => {
    bed = await AiTestBed.create();
  });

  it('starts with a dollar a day and twenty a month, and nothing spent', async (): Promise<void> => {
    const status: BackgroundBudgetStatus = await bed.allowance.status();

    expect(status).toEqual({
      budget: defaultBackgroundBudget,
      today: { tokens: 0, cost: 0, costIsEstimate: false },
      month: { tokens: 0, cost: 0, costIsEstimate: false },
      isPaused: false,
    });
  });

  it('counts only what agents do by themselves', async (): Promise<void> => {
    await spend('claude-opus-5-5', 1_000_000, 0, false);
    await spend('claude-opus-5-5', 100_000, 10_000, true);

    const status: BackgroundBudgetStatus = await bed.allowance.status();

    expect(status.today.tokens).toBe(110_000);
    expect(status.today.cost).toBeCloseTo(0.6);
    expect(status.today.costIsEstimate).toBe(true);
  });

  it('pauses once the day’s dollars are spent', async (): Promise<void> => {
    await spend('claude-opus-5-5', 200_000, 0, true);
    await expect(bed.allowance.isPaused()).resolves.toBe(false);

    await spend('claude-opus-5-5', 50_000, 0, true);

    await expect(bed.allowance.isPaused()).resolves.toBe(true);
  });

  it('counts a model with no known price at a high rate', async (): Promise<void> => {
    await spend('my-own-model', 100_000, 0, true, AiPreset.Custom);

    await expect(bed.allowance.status()).resolves.toMatchObject({ today: { cost: 1 }, isPaused: true });
  });

  it('never counts Ollama, which runs on this computer', async (): Promise<void> => {
    await spend('llama3.2:3b', 10_000_000, 0, true, AiPreset.Ollama);

    await expect(bed.allowance.status()).resolves.toMatchObject({ today: { tokens: 0 }, isPaused: false });
  });

  it('pauses on tokens, by the day and by the month, and lifts with a new day', async (): Promise<void> => {
    await bed.allowance.setBudget({ unit: BudgetUnit.Tokens, daily: 1000, monthly: 1500 });
    await spend('claude-haiku-5-5', 900, 100, true);
    await expect(bed.allowance.isPaused()).resolves.toBe(true);

    bed.clock.advance(86_400_000);
    await expect(bed.allowance.isPaused()).resolves.toBe(false);
    await spend('claude-haiku-5-5', 500, 0, true);

    await expect(bed.allowance.status()).resolves.toMatchObject({
      today: { tokens: 500 },
      month: { tokens: 1500 },
      isPaused: true,
    });
  });

  it('tells of a pause once, and again only for a new day’s pause', async (): Promise<void> => {
    await bed.allowance.setBudget({ unit: BudgetUnit.Tokens, daily: 1000, monthly: undefined });
    await spend('claude-haiku-5-5', 600, 0, true);
    await bed.allowance.announce();
    expect(bed.pauseAlert.shown).toEqual([]);

    await spend('claude-haiku-5-5', 600, 0, true);
    await bed.allowance.announce();
    await spend('claude-haiku-5-5', 600, 0, true);
    await bed.allowance.announce();

    expect(bed.pauseAlert.shown).toHaveLength(1);
    expect(bed.pauseAlert.shown[0]).toMatchObject({ today: { tokens: 1200 }, isPaused: true });

    bed.clock.advance(86_400_000);
    await spend('claude-haiku-5-5', 1000, 0, true);
    await bed.allowance.announce();

    expect(bed.pauseAlert.shown).toHaveLength(2);
  });

  it('tells of a pause again once a raised limit is reached', async (): Promise<void> => {
    await bed.allowance.setBudget({ unit: BudgetUnit.Tokens, daily: 1000, monthly: undefined });
    await spend('claude-haiku-5-5', 1000, 0, true);
    await bed.allowance.announce();
    await bed.allowance.setBudget({ unit: BudgetUnit.Tokens, daily: 2000, monthly: undefined });
    await spend('claude-haiku-5-5', 1000, 0, true);
    await bed.allowance.announce();

    expect(bed.pauseAlert.shown).toHaveLength(2);
  });

  it('tells of the month’s limit once the day’s has lifted', async (): Promise<void> => {
    await bed.allowance.setBudget({ unit: BudgetUnit.Tokens, daily: 1000, monthly: 1500 });
    await spend('claude-haiku-5-5', 1000, 0, true);
    await bed.allowance.announce();
    bed.clock.advance(86_400_000);
    await spend('claude-haiku-5-5', 500, 0, true);
    await bed.allowance.announce();

    expect(bed.pauseAlert.shown).toHaveLength(2);
  });

  it('does not tell of a pause the user caused by lowering the budget', async (): Promise<void> => {
    await spend('claude-haiku-5-5', 1000, 0, true);
    await bed.allowance.setBudget({ unit: BudgetUnit.Tokens, daily: 500, monthly: undefined });
    await bed.allowance.announce();

    expect(bed.notifier.budget?.isPaused).toBe(true);
    expect(bed.pauseAlert.shown).toEqual([]);
  });

  it('does not tell again of a pause already in place when Orbit starts', async (): Promise<void> => {
    await bed.budgets.save({ unit: BudgetUnit.Tokens, daily: 500, monthly: undefined });
    await spend('claude-haiku-5-5', 1000, 0, true);
    await bed.allowance.start();
    await bed.allowance.announce();

    expect(bed.pauseAlert.shown).toEqual([]);
  });

  it('keeps a budget with no daily limit, and tells windows', async (): Promise<void> => {
    await bed.allowance.setBudget({ unit: BudgetUnit.Dollars, daily: undefined, monthly: 5 });

    await expect(bed.budgets.read()).resolves.toEqual({ unit: BudgetUnit.Dollars, daily: undefined, monthly: 5 });
    expect(bed.notifier.budget?.budget.monthly).toBe(5);
  });
});
