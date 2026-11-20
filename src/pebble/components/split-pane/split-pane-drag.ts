/**
 * A divider of a {@link SplitPane} being dragged.
 */
export interface SplitPaneDrag {
  /** Which divider: 0 for the first. */
  readonly index: number;
  /** Where the pointer went down, in client pixels. */
  readonly startX: number;
  /** The pane's width when the drag began. */
  readonly startSize: number;
}
