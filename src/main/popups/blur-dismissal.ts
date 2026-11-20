import type { ScreenRectangle } from './screen-rectangle';

/**
 * When, and for which anchor, an interactive pop-up last closed because focus moved elsewhere.
 */
export interface BlurDismissal {
  readonly anchor: ScreenRectangle;
  readonly at: number;
}
