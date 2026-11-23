/**
 * Text from a message made safe and short for a notification: control characters and the
 * characters that reorder or hide text (bidi overrides, zero-width marks) go, runs of space become
 * one, and anything long is cut with an ellipsis. A notification shows text only, so nothing
 * from a message can change how it looks or acts.
 * @param text The text, as it came.
 * @param longest The most characters to keep.
 * @returns Returns the plain text.
 */
export function plainNoticeText(text: string, longest: number): string {
  const plain: string = text
    .replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  // By what people see as characters, so an emoji or an accented letter is never cut in two.
  const characters: ReadonlyArray<string> = Array.from(
    new Intl.Segmenter().segment(plain),
    (part: Intl.SegmentData): string => part.segment,
  );
  return characters.length <= longest
    ? plain
    : `${characters
        .slice(0, longest - 1)
        .join('')
        .trimEnd()}…`;
}
