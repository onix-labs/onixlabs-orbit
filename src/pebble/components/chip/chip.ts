import { NgTemplateOutlet } from '@angular/common';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  input,
  type InputSignal,
  type InputSignalWithTransform,
  model,
  type ModelSignal,
  output,
  type OutputEmitterRef,
} from '@angular/core';

import { Intent } from '../../core/intent';
import { CloseButton } from '../close-button/close-button';
import { Icon } from '../icon/icon';

/**
 * A compact tag, filter or recipient. Optionally removable (an "×" that emits `removed`, also on
 * Backspace or Delete while the chip is focused) or selectable (a toggle button, for filters):
 * `<pebble-chip removable (removed)="drop(tag)">{{ tag }}</pebble-chip>`.
 */
@Component({
  selector: 'pebble-chip',
  imports: [NgTemplateOutlet, CloseButton, Icon],
  templateUrl: './chip.html',
  styleUrl: './chip.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.data-intent]': 'intent()',
    '[attr.data-selected]': 'selected() ? "" : null',
  },
})
export class Chip {
  public readonly intent: InputSignal<Intent> = input<Intent>(Intent.Neutral);
  public readonly icon: InputSignal<string | undefined> = input<string | undefined>(undefined);
  public readonly removable: InputSignalWithTransform<boolean, unknown> = input<boolean, unknown>(false, {
    transform: booleanAttribute,
  });
  /** The remove button's accessible name, such as `"Remove Work"`. */
  public readonly removeLabel: InputSignal<string> = input<string>('Remove');
  public readonly selectable: InputSignalWithTransform<boolean, unknown> = input<boolean, unknown>(false, {
    transform: booleanAttribute,
  });
  public readonly selected: ModelSignal<boolean> = model<boolean>(false);
  public readonly disabled: InputSignalWithTransform<boolean, unknown> = input<boolean, unknown>(false, {
    transform: booleanAttribute,
  });
  public readonly removed: OutputEmitterRef<void> = output();

  protected toggle(): void {
    this.selected.set(!this.selected());
  }

  protected remove(): void {
    this.removed.emit();
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (this.removable() && !this.disabled() && (event.key === 'Backspace' || event.key === 'Delete')) {
      event.preventDefault();
      this.remove();
    }
  }
}
