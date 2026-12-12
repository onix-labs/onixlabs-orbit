/**
 * Where a drag would put an event, drawn as a dashed outline: one piece for each day it covers.
 */
export interface DragGhost {
  readonly key: string;
  readonly day: number;
  readonly top: string;
  readonly height: string;
  /** Its times, on the first piece only. */
  readonly label: string;
}
