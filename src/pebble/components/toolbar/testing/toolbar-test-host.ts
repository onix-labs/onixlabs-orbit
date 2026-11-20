import { ChangeDetectionStrategy, Component } from '@angular/core';

import { Toolbar } from '../toolbar';

/**
 * A message toolbar of three buttons (one unavailable) for the toolbar's spec.
 */
@Component({
  selector: 'pebble-toolbar-test-host',
  imports: [Toolbar],
  templateUrl: './toolbar-test-host.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ToolbarTestHost {}
