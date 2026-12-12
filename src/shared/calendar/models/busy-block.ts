import type { ShowAs } from './show-as';

/**
 * A time someone is taken, as ISO instants, and how: busy, tentative or away.
 */
export interface BusyBlock {
  readonly start: string;
  readonly end: string;
  readonly showAs: ShowAs;
}
