/**
 * Where a drag would put an event, drawn as a dashed outline.
 */
export interface DragGhost {
  readonly day: number;
  readonly startMinute: number;
  readonly endMinute: number;
  readonly top: string;
  readonly height: string;
  readonly label: string;
}
