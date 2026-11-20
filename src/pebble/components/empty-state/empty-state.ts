import { ChangeDetectionStrategy, Component, input, type InputSignal } from '@angular/core';

import { Icon } from '../icon/icon';

/**
 * What an empty list, folder or search shows instead: an icon, a heading, a line of text and any
 * projected actions: `<pebble-empty-state icon="inbox" heading="All caught up" text="No new mail." />`.
 */
@Component({
  selector: 'pebble-empty-state',
  imports: [Icon],
  templateUrl: './empty-state.html',
  styleUrl: './empty-state.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmptyState {
  public readonly heading: InputSignal<string> = input.required<string>();
  public readonly icon: InputSignal<string | undefined> = input<string | undefined>(undefined);
  public readonly text: InputSignal<string | undefined> = input<string | undefined>(undefined);
}
