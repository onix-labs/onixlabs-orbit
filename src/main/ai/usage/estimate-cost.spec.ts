import { describe, expect, it } from 'vitest';

import { estimateCost } from './estimate-cost';

describe('estimateCost', (): void => {
  it('prices a listed model per million tokens', (): void => {
    expect(estimateCost('claude-opus-5-5', 1_000_000, 100_000)).toBeCloseTo(6);
  });

  it('uses the longest listed prefix of a dated name', (): void => {
    expect(estimateCost('gpt-4.1-mini-2025-04-14', 1_000_000, 0)).toBeCloseTo(0.4);
  });

  it('knows nothing of other models', (): void => {
    expect(estimateCost('my-own-model', 10, 10)).toBeUndefined();
  });
});
