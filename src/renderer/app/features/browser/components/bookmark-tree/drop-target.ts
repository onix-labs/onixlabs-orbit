import type { DropPosition } from './drop-position';

/**
 * The item a dragged bookmark is over, and where against it the bookmark would go.
 */
export interface DropTarget {
  readonly id: string;
  readonly position: DropPosition;
}
