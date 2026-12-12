import { describe, expect, it } from 'vitest';

import { estimateCost } from './estimate-cost';

describe('estimateCost', (): void => {
  it('prices a call per million tokens', (): void => {
    expect(estimateCost({ inputPerMillion: 4, outputPerMillion: 20 }, 1_000_000, 100_000)).toBeCloseTo(6);
  });

  it('knows nothing without a price', (): void => {
    expect(estimateCost(undefined, 10, 10)).toBeUndefined();
  });
});
