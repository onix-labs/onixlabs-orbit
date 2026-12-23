import { describe, expect, it } from 'vitest';

import { SwipeCooldown } from './swipe-cooldown';

describe('SwipeCooldown', (): void => {
  it('takes one swipe per page until its glide is over', (): void => {
    let now: number = 0;
    const cooldown: SwipeCooldown = new SwipeCooldown((): number => now);

    expect(cooldown.accept(1)).toBe(true);
    now = 600;
    expect(cooldown.accept(1)).toBe(false);
    expect(cooldown.accept(2)).toBe(true);
    now = 1000;
    expect(cooldown.accept(1)).toBe(true);
  });
});
