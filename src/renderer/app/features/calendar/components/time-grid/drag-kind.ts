/**
 * What a drag in the time grid is doing.
 */
export enum DragKind {
  Create = 'create',
  Move = 'move',
  /** Drags an event's start, from its top edge. */
  StretchStart = 'stretch-start',
  /** Drags an event's end, from its bottom edge. */
  StretchEnd = 'stretch-end',
}
