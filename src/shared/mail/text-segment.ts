import type { TextSegmentKind } from './text-segment-kind';

/**
 * A piece of plain-text mail: words, or a link that Orbit opens in its own browser.
 */
export interface TextSegment {
  readonly kind: TextSegmentKind;
  readonly text: string;
}
