/**
 * What the window lock holds still, per window. Ported from Neo.
 */
export interface WindowLock {
  /** The window stays above other apps' windows. */
  readonly keepOnTop: boolean;
  /** The window can't be moved or resized. */
  readonly pinInPlace: boolean;
  /** Tabs can't be closed or reordered. */
  readonly lockTabs: boolean;
  /** The side panel stays as it is. */
  readonly lockLayout: boolean;
}
