/** One wheel event of a trackpad gesture, as `SwipeTracker` judges it. */
export interface SwipeStep {
  /** When, in milliseconds. */
  readonly at: number;
  readonly deltaX: number;
  readonly deltaY: number;
  /** Whether the page took it: a script handled it, or something under the pointer scrolls that way. */
  readonly isUsedByPage: boolean;
}
