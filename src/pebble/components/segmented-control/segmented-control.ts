import { ChangeDetectionStrategy, Component, input, type InputSignal, model, type ModelSignal } from '@angular/core';

import { Icon } from '../icon/icon';
import type { SegmentedOption } from './segmented-option';

let nextGroupId: number = 0;

/**
 * A small set of mutually exclusive choices shown side by side. Built on native radio buttons, so
 * the arrow keys and screen readers work as they do for any radio group.
 */
@Component({
  selector: 'pebble-segmented-control',
  imports: [Icon],
  templateUrl: './segmented-control.html',
  styleUrl: './segmented-control.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SegmentedControl {
  public readonly options: InputSignal<ReadonlyArray<SegmentedOption>> =
    input.required<ReadonlyArray<SegmentedOption>>();
  public readonly label: InputSignal<string> = input.required<string>();
  public readonly value: ModelSignal<string> = model<string>('');

  protected readonly groupName: string = `pebble-segmented-${String(nextGroupId++)}`;

  protected choose(option: SegmentedOption): void {
    this.value.set(option.value);
  }
}
