/**
 * One picture a site offers as its icon, from a `<link>` in its page or from its web app manifest,
 * already checked: its address is `https:`.
 */
export interface IconCandidate {
  readonly url: string;
  /** The square sizes it says it has, in pixels; empty when it names none. */
  readonly sizes: ReadonlyArray<number>;
  /** An SVG picture, sharp at any size. */
  readonly isScalable: boolean;
  /**
   * Made for a launcher to crop to its own shape (a manifest's `maskable` purpose), so it carries a
   * wide margin and looks small in the dock.
   */
  readonly isMaskable: boolean;
}
