/**
 * A busy time drawn on a row of the scheduling view, as a share of the row's width.
 */
export interface ScheduleBlock {
  readonly key: string;
  readonly left: number;
  readonly width: number;
  /** `busy`, `tentative` or `away`, as a class modifier. */
  readonly kind: string;
  readonly label: string;
}
