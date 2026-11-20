import { ChangeDetectionStrategy, Component, signal, type WritableSignal } from '@angular/core';

import { Tab } from '../../tab/tab';
import { Tabs } from '../tabs';

/**
 * Three tabs (the last unavailable) for the tabs' spec.
 */
@Component({
  selector: 'pebble-tabs-test-host',
  imports: [Tabs, Tab],
  templateUrl: './tabs-test-host.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TabsTestHost {
  public readonly section: WritableSignal<string> = signal<string>('');
}
