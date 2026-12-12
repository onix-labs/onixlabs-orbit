import { ModelPriceSource } from '@shared/ai/model-price-source';
import { describe, expect, it } from 'vitest';

import { describeModelPrice } from './describe-model-price';

describe('describeModelPrice', (): void => {
  it('gives a listed price per million tokens in and out', (): void => {
    expect(
      describeModelPrice({
        model: 'claude-haiku-5-5',
        inputPerMillion: 0.1,
        outputPerMillion: 20,
        source: ModelPriceSource.Listed,
        checkedOn: '2026-11',
      }),
    ).toBe('$0.1 in · $20.00 out per million tokens');
  });

  it('says when the price is the user’s own', (): void => {
    expect(
      describeModelPrice({
        model: 'grok-4.7',
        inputPerMillion: 3,
        outputPerMillion: 15,
        source: ModelPriceSource.User,
        checkedOn: undefined,
      }),
    ).toBe('$3.00 in · $15.00 out per million tokens (your price)');
  });

  it('says the price is unknown rather than leaving it blank', (): void => {
    expect(describeModelPrice(undefined)).toBe('Price unknown');
    expect(
      describeModelPrice({
        model: 'grok-4.7',
        inputPerMillion: undefined,
        outputPerMillion: undefined,
        source: ModelPriceSource.Unknown,
        checkedOn: undefined,
      }),
    ).toBe('Price unknown');
  });

  it('calls a model on this computer free', (): void => {
    expect(
      describeModelPrice({
        model: 'llama3.2:3b',
        inputPerMillion: 0,
        outputPerMillion: 0,
        source: ModelPriceSource.Local,
        checkedOn: undefined,
      }),
    ).toBe('Free (runs on this computer)');
  });
});
