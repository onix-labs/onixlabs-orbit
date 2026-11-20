import { ChangeDetectionStrategy, Component } from '@angular/core';

import { PopoverTrigger } from '../../popover-trigger/popover-trigger';
import { Popover } from '../popover';

/**
 * A filter button with a popover, for the popover's spec.
 */
@Component({
  selector: 'pebble-popover-test-host',
  imports: [Popover, PopoverTrigger],
  templateUrl: './popover-test-host.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PopoverTestHost {}
