/**
 * What a drag by whole days does: in the month view, or along the all-day row of the week.
 */
export enum DayDragKind {
  Move = 'move',
  /** Drags an all-day event's first day. */
  StretchStart = 'stretch-start',
  /** Drags an all-day event's last day. */
  StretchEnd = 'stretch-end',
}
