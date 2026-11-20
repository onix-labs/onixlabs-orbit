import { ChangeDetectionStrategy, Component, input, type InputSignal } from '@angular/core';

/**
 * A single figure with its label and an optional caption: `<pebble-stat label="Unread" value="12" caption="3 today" />`.
 */
@Component({
  selector: 'pebble-stat',
  templateUrl: './stat.html',
  styleUrl: './stat.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Stat {
  public readonly label: InputSignal<string> = input.required<string>();
  public readonly value: InputSignal<string> = input.required<string>();
  public readonly caption: InputSignal<string | undefined> = input<string | undefined>(undefined);
}
