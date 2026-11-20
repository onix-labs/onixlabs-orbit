import { ChangeDetectionStrategy, Component, computed, input, type InputSignal, type Signal } from '@angular/core';

import { Intent } from '../../core/intent';

/**
 * How far along something is: `<pebble-progress-bar label="Downloading" [value]="42" />`. Without
 * a value it is indeterminate (a sliding bar), for work of unknown length.
 */
@Component({
  selector: 'pebble-progress-bar',
  templateUrl: './progress-bar.html',
  styleUrl: './progress-bar.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'progressbar',
    'aria-valuemin': '0',
    '[attr.aria-valuemax]': 'max()',
    '[attr.aria-valuenow]': 'clamped() ?? null',
    '[attr.aria-label]': 'label()',
    '[attr.data-intent]': 'intent()',
    '[attr.data-indeterminate]': 'clamped() === undefined ? "" : null',
  },
})
export class ProgressBar {
  public readonly label: InputSignal<string> = input.required<string>();
  public readonly value: InputSignal<number | undefined> = input<number | undefined>(undefined);
  public readonly max: InputSignal<number> = input<number>(100);
  public readonly intent: InputSignal<Intent> = input<Intent>(Intent.Primary);

  protected readonly clamped: Signal<number | undefined> = computed<number | undefined>((): number | undefined => {
    const value: number | undefined = this.value();
    return value === undefined ? undefined : Math.min(this.max(), Math.max(0, value));
  });
  protected readonly width: Signal<string | null> = computed<string | null>((): string | null => {
    const value: number | undefined = this.clamped();
    return value === undefined || this.max() <= 0 ? null : `${String((value / this.max()) * 100)}%`;
  });
}
