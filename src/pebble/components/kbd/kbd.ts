import { ChangeDetectionStrategy, Component, input, type InputSignal } from '@angular/core';

/**
 * A keyboard shortcut, drawn as raised keys: `<pebble-kbd [keys]="['⌘', 'K']" />`, or one key as
 * projected content: `<pebble-kbd>Esc</pebble-kbd>`.
 */
@Component({
  selector: 'pebble-kbd',
  templateUrl: './kbd.html',
  styleUrl: './kbd.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Kbd {
  public readonly keys: InputSignal<ReadonlyArray<string>> = input<ReadonlyArray<string>>([]);
}
