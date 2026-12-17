import { OrbitPartName } from '@shared/actions/orbit-part-name';
import { AiPreset } from '@shared/ai/ai-preset';
import type { ModelPriceInfo } from '@shared/ai/model-price-info';
import { ModelPriceSource } from '@shared/ai/model-price-source';
import type { UsageRow } from '@shared/ai/usage-row';
import { beforeEach, describe, expect, it } from 'vitest';

import { AiTestBed } from '../testing/ai-test-bed';

describe('ModelPriceBook', (): void => {
  let bed: AiTestBed;

  beforeEach(async (): Promise<void> => {
    bed = await AiTestBed.create();
  });

  it('says where each price comes from, and when one is not known', async (): Promise<void> => {
    const prices: ReadonlyArray<ModelPriceInfo> = await bed.prices.describe(
      ['claude-opus-5-5', 'grok-unlisted', 'llama3.2:3b'],
      new Set<string>(['llama3.2:3b']),
    );

    expect(prices).toEqual([
      {
        model: 'claude-opus-5-5',
        inputPerMillion: 4,
        outputPerMillion: 20,
        source: ModelPriceSource.Listed,
        checkedOn: '2026-12',
      },
      {
        model: 'grok-unlisted',
        inputPerMillion: undefined,
        outputPerMillion: undefined,
        source: ModelPriceSource.Unknown,
        checkedOn: undefined,
      },
      {
        model: 'llama3.2:3b',
        inputPerMillion: 0,
        outputPerMillion: 0,
        source: ModelPriceSource.Local,
        checkedOn: undefined,
      },
    ]);
  });

  it('uses a price the user entered over the list, until it is forgotten', async (): Promise<void> => {
    await bed.prices.set({ model: 'claude-opus-5-5', inputPerMillion: 1, outputPerMillion: 2 });

    await expect(bed.prices.priceOf('claude-opus-5-5')).resolves.toEqual({ inputPerMillion: 1, outputPerMillion: 2 });

    await bed.prices.set({ model: 'claude-opus-5-5', inputPerMillion: undefined, outputPerMillion: undefined });

    await expect(bed.prices.priceOf('claude-opus-5-5')).resolves.toEqual({ inputPerMillion: 4, outputPerMillion: 20 });
  });

  it('estimates usage of an unlisted model at the price the user entered', async (): Promise<void> => {
    await bed.prices.set({ model: 'grok-unlisted', inputPerMillion: 3, outputPerMillion: 15 });

    await bed.usage.record({
      provider: AiPreset.Xai,
      model: 'grok-unlisted',
      agent: OrbitPartName.Mail,
      usage: { inputTokens: 1_000_000, outputTokens: 0, cost: undefined },
      isBackground: false,
    });
    const rows: ReadonlyArray<UsageRow> = await bed.usage.list(1);

    expect(rows[0]?.cost).toBeCloseTo(3);
    expect(rows[0]?.costIsEstimate).toBe(true);
  });

  it('lists a model the user priced even when no connection offers it', async (): Promise<void> => {
    await bed.prices.set({ model: 'my-own-model', inputPerMillion: 1, outputPerMillion: 1 });

    const prices: ReadonlyArray<ModelPriceInfo> = await bed.prices.describe([], new Set<string>());

    expect(prices.map((price: ModelPriceInfo): string => price.model)).toEqual(['my-own-model']);
  });
});
