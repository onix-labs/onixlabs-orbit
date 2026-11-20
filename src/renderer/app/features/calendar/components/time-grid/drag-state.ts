import type { DragKind } from './drag-kind';
import type { TimeGridBlock } from './time-grid-block';

/**
 * A drag under way in the time grid.
 */
export interface DragState {
  readonly kind: DragKind;
  readonly pointerId: number;
  readonly originDay: number;
  readonly originMinute: number;
  readonly day: number;
  readonly minute: number;
  readonly block?: TimeGridBlock | undefined;
  readonly hasMoved: boolean;
}
