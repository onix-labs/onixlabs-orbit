import type { ConnectedPosition } from '@angular/cdk/overlay';

import { Placement } from './placement';

const above: ConnectedPosition = { originX: 'center', originY: 'top', overlayX: 'center', overlayY: 'bottom' };
const below: ConnectedPosition = { originX: 'center', originY: 'bottom', overlayX: 'center', overlayY: 'top' };
const start: ConnectedPosition = { originX: 'start', originY: 'center', overlayX: 'end', overlayY: 'center' };
const end: ConnectedPosition = { originX: 'end', originY: 'center', overlayX: 'start', overlayY: 'center' };
const belowStart: ConnectedPosition = { originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top' };
const aboveStart: ConnectedPosition = { originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'bottom' };

/**
 * The positions an overlay tries, in order, for a preferred placement: the placement itself, then
 * the opposite side, so it flips at the window's edges.
 * @param placement The preferred side.
 * @param align Whether to line the overlay up with its trigger's start edge (popovers) rather than
 *   centre it (tooltips), when above or below.
 * @returns Returns the positions.
 */
export function connectedPositions(placement: Placement, align: boolean = false): Array<ConnectedPosition> {
  const top: ConnectedPosition = align ? aboveStart : above;
  const bottom: ConnectedPosition = align ? belowStart : below;
  switch (placement) {
    case Placement.Above:
      return [top, bottom];
    case Placement.Below:
      return [bottom, top];
    case Placement.Start:
      return [start, end, bottom];
    case Placement.End:
      return [end, start, bottom];
  }
}
