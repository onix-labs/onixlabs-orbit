import { ChangeDetectionStrategy, Component, signal, type WritableSignal } from '@angular/core';

import { ListItem } from '../../list-item/list-item';
import { List } from '../list';

/**
 * A list of three mails (the second unavailable) for the list's spec.
 */
@Component({
  selector: 'pebble-list-test-host',
  imports: [List, ListItem],
  templateUrl: './list-test-host.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ListTestHost {
  public readonly mails: ReadonlyArray<string> = ['Welcome', 'Invoice', 'Lunch?'];
  public readonly opened: WritableSignal<string | undefined> = signal<string | undefined>(undefined);
}
