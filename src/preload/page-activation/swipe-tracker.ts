import type { SwipeStep } from './swipe-step';

/** A pause this long between wheel events means the fingers (and their glide) have stopped. */
const gestureGapMs: number = 180;
/** How far, in CSS pixels, a swipe goes before it counts. */
const swipeDistance: number = 280;
/** How far a gesture goes before its direction is judged. */
const judgedDistance: number = 24;

/**
 * Tells a two-finger sideways swipe past the page's edge from ordinary scrolling. The trackpad
 * reports one gesture as a run of wheel events, its glide included; a gesture gives at most one
 * swipe, and gives none once the page used any of it or it turned out to go up or down.
 */
export class SwipeTracker {
  private lastAt: number | undefined = undefined;
  private across: number = 0;
  private along: number = 0;
  private isOver: boolean = false;

  /**
   * Takes the gesture's next step.
   * @param step The wheel event.
   * @returns Returns `'back'` or `'forward'` on the step that completes a swipe.
   */
  public step(step: SwipeStep): 'back' | 'forward' | undefined {
    if (this.lastAt === undefined || step.at - this.lastAt > gestureGapMs) {
      this.across = 0;
      this.along = 0;
      this.isOver = false;
    }
    this.lastAt = step.at;
    if (this.isOver) {
      return undefined;
    }
    this.across += step.deltaX;
    this.along += Math.abs(step.deltaY);
    const distance: number = Math.abs(this.across);
    const isUpright: boolean = this.along > judgedDistance && this.along * 2 > distance;
    if (step.isUsedByPage || isUpright) {
      this.isOver = true;
      return undefined;
    }
    if (distance < swipeDistance) {
      return undefined;
    }
    this.isOver = true;
    return this.across < 0 ? 'back' : 'forward';
  }
}
