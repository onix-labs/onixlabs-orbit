import { ChangeDetectionStrategy, Component } from '@angular/core';

import { Tooltip } from '../tooltip';

/**
 * An icon button with a tooltip, for the tooltip's spec.
 */
@Component({
  selector: 'pebble-tooltip-test-host',
  imports: [Tooltip],
  templateUrl: './tooltip-test-host.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TooltipTestHost {}
