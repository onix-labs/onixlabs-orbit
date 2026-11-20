import { describe, expect, it } from 'vitest';

import { nextZoomFactor } from './next-zoom-factor';

describe('nextZoomFactor', (): void => {
  it('steps through the levels', (): void => {
    expect(nextZoomFactor(1, true)).toBe(1.1);
    expect(nextZoomFactor(1, false)).toBe(0.9);
  });

  it('snaps an odd level to the next step', (): void => {
    expect(nextZoomFactor(1.05, true)).toBe(1.1);
  });

  it('stops at either end', (): void => {
    expect(nextZoomFactor(5, true)).toBe(5);
    expect(nextZoomFactor(0.25, false)).toBe(0.25);
  });
});
