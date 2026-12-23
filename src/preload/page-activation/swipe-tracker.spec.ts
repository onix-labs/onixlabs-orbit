import { describe, expect, it } from 'vitest';

import type { SwipeStep } from './swipe-step';
import { SwipeTracker } from './swipe-tracker';

// A gesture of `count` equal steps, 16 ms apart, and the swipes it gave.
function swipesOf(
  tracker: SwipeTracker,
  count: number,
  step: Partial<SwipeStep>,
  start: number = 0,
): ReadonlyArray<string> {
  const swipes: Array<string> = [];
  for (let index: number = 0; index < count; index += 1) {
    const swipe: string | undefined = tracker.step({
      deltaX: 0,
      deltaY: 0,
      isUsedByPage: false,
      ...step,
      at: start + index * 16,
    });
    if (swipe !== undefined) {
      swipes.push(swipe);
    }
  }
  return swipes;
}

describe('SwipeTracker', (): void => {
  it('goes back once for a long swipe to the left, its glide included', (): void => {
    expect(swipesOf(new SwipeTracker(), 60, { deltaX: -20 })).toEqual(['back']);
  });

  it('goes forward for a swipe the other way', (): void => {
    expect(swipesOf(new SwipeTracker(), 60, { deltaX: 20 })).toEqual(['forward']);
  });

  it('gives another swipe only after the fingers stop', (): void => {
    const tracker: SwipeTracker = new SwipeTracker();
    expect(swipesOf(tracker, 30, { deltaX: -20 })).toEqual(['back']);
    expect(swipesOf(tracker, 30, { deltaX: -20 }, 30 * 16)).toEqual([]);
    expect(swipesOf(tracker, 30, { deltaX: -20 }, 5000)).toEqual(['back']);
  });

  it('ignores a short nudge and slanted scrolling', (): void => {
    expect(swipesOf(new SwipeTracker(), 5, { deltaX: -20 })).toEqual([]);
    expect(swipesOf(new SwipeTracker(), 60, { deltaX: -20, deltaY: 15 })).toEqual([]);
  });

  it('gives none for a gesture that began by scrolling something in the page', (): void => {
    const tracker: SwipeTracker = new SwipeTracker();
    swipesOf(tracker, 3, { deltaX: -20, isUsedByPage: true });
    expect(swipesOf(tracker, 60, { deltaX: -20 }, 3 * 16)).toEqual([]);
  });
});
