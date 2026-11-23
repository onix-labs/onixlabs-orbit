/**
 * A picture a message carries with it and shows in place (`cid:`), ready to show: never fetched
 * from the internet.
 */
export interface InlineImage {
  /** The name the body uses for it, without `cid:`. */
  readonly contentId: string;
  /** The picture as a `data:` address, only ever a PNG, JPEG, GIF or WebP. */
  readonly dataUrl: string;
}
