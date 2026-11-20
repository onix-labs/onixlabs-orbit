import type { TextSegment } from './text-segment';
import { TextSegmentKind } from './text-segment-kind';

const webLink: RegExp = /https?:\/\/[^\s<>"']+/gi;

/**
 * Splits plain-text mail into words and links, so the reading pane can show links as buttons that
 * open in Orbit's browser while the rest stays text (never HTML).
 * @param text The text.
 * @returns Returns the segments, in order.
 */
export function linkifyText(text: string): ReadonlyArray<TextSegment> {
  const segments: Array<TextSegment> = [];
  let position: number = 0;
  for (const match of text.matchAll(webLink)) {
    const link: string = match[0].replace(/[).,;:!?]+$/, '');
    const start: number = match.index;
    if (start > position) {
      segments.push({ kind: TextSegmentKind.Text, text: text.slice(position, start) });
    }
    segments.push({ kind: TextSegmentKind.Link, text: link });
    position = start + link.length;
  }
  if (position < text.length) {
    segments.push({ kind: TextSegmentKind.Text, text: text.slice(position) });
  }
  return segments;
}
