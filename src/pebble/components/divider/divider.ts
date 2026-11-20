import { ChangeDetectionStrategy, Component, input, type InputSignal } from '@angular/core';

import { Orientation } from '../../core/orientation';

/**
 * A thin rule between groups of content, announced as a separator. Vertical dividers stretch to
 * their row's height. With a label, the text sits in the middle of the rule:
 * `<pebble-divider />`, `<pebble-divider label="Older" />`, `<pebble-divider [orientation]="vertical" />`.
 */
@Component({
  selector: 'pebble-divider',
  templateUrl: './divider.html',
  styleUrl: './divider.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'separator',
    '[attr.aria-orientation]': 'orientation()',
    '[attr.data-orientation]': 'orientation()',
    '[attr.aria-label]': 'label() ?? null',
  },
})
export class Divider {
  public readonly orientation: InputSignal<Orientation> = input<Orientation>(Orientation.Horizontal);
  public readonly label: InputSignal<string | undefined> = input<string | undefined>(undefined);
}
