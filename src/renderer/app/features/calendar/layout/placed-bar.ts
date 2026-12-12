import type { BarSpan } from './bar-span';

/**
 * An occurrence drawn as one bar across the days it covers in a row of days, in a lane of its own
 * so bars that share a day stack rather than overlap.
 */
export interface PlacedBar extends BarSpan {
  /** Its lane, from 0 at the top. */
  readonly lane: number;
}
