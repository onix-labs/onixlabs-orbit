import { ChangeDetectionStrategy, Component, input, type InputSignal } from '@angular/core';

import { Orientation } from '../../core/orientation';

/**
 * A region that scrolls with Pebble's thin scrollbars, and that the keyboard can reach and scroll
 * (it takes focus, so the arrow and Page keys work). Named regions are announced as landmarks:
 * `<pebble-scroll-area label="Message">…</pebble-scroll-area>`. It fills its parent unless sized;
 * `orientation` picks the direction it scrolls in.
 */
@Component({
  selector: 'pebble-scroll-area',
  templateUrl: './scroll-area.html',
  styleUrl: './scroll-area.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    tabindex: '0',
    '[attr.role]': 'label() === undefined ? null : "region"',
    '[attr.aria-label]': 'label() ?? null',
    '[attr.data-orientation]': 'orientation()',
  },
})
export class ScrollArea {
  public readonly label: InputSignal<string | undefined> = input<string | undefined>(undefined);
  public readonly orientation: InputSignal<Orientation> = input<Orientation>(Orientation.Vertical);
}
