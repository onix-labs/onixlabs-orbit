import { ChangeDetectionStrategy, Component, input, type InputSignal, model, type ModelSignal } from '@angular/core';

import { Icon } from '../icon/icon';
import { Tooltip } from '../tooltip/tooltip';
import type { SegmentedOption } from './segmented-option';

let nextGroupId: number = 0;

/**
 * A small set of mutually exclusive choices shown side by side. Built on native radio buttons, so
 * the arrow keys and screen readers work as they do for any radio group.
 *
 * A bar short of room can show only the options' icons, or only their labels, by setting
 * `--pebble-segmented-show` to `icons` or `labels` on the control (from a container query, say).
 * With icons only, each label is still there for screen readers, and the hint for the pointer.
 */
@Component({
  selector: 'pebble-segmented-control',
  imports: [Icon, Tooltip],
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
